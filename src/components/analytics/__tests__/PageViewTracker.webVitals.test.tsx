/**
 * @file src/components/analytics/__tests__/PageViewTracker.webVitals.test.tsx
 */
import { act, render } from "@testing-library/react";
import React from "react";

const mockUsePathname = jest.fn<string | null, []>();
jest.mock("next/navigation", () => ({
  usePathname: () => mockUsePathname(),
}));

import PageViewTracker from "@/components/analytics/PageViewTracker";

interface ObservedCall {
  type: string;
  buffered?: boolean;
  callback: (list: { getEntries: () => Array<{ startTime: number; duration: number }> }) => void;
}

const mockFetch = jest.fn<Promise<{ ok: boolean }>, [string, RequestInit?]>();
let observed: ObservedCall[] = [];
let visibilityStateValue: DocumentVisibilityState = "visible";

function installPerformanceObserverMock(): void {
  observed = [];
  class MockPerformanceObserver {
    private readonly cb: ObservedCall["callback"];
    constructor(cb: ObservedCall["callback"]) {
      this.cb = cb;
    }
    observe(options: { type: string; buffered?: boolean }): void {
      observed.push({ ...options, callback: this.cb });
    }
    disconnect(): void {}
  }
  Object.defineProperty(window, "PerformanceObserver", {
    value: MockPerformanceObserver,
    configurable: true,
    writable: true,
  });
}

function postedInteractions(): string[][] {
  return mockFetch.mock.calls
    .filter(([url]) => url === "/api/track/pageview")
    .map(([, init]) => {
      const body: unknown = JSON.parse(String(init?.body ?? "{}"));
      if (
        typeof body === "object" &&
        body !== null &&
        "interactions" in body &&
        Array.isArray(body.interactions)
      ) {
        return body.interactions.filter((x): x is string => typeof x === "string");
      }
      return [];
    });
}

beforeEach(() => {
  mockUsePathname.mockReset();
  mockFetch.mockReset();
  mockFetch.mockResolvedValue({ ok: true });
  visibilityStateValue = "visible";
  Object.defineProperty(document, "visibilityState", {
    get: () => visibilityStateValue,
    configurable: true,
  });
  Object.defineProperty(window, "fetch", { value: mockFetch, configurable: true, writable: true });
  Object.defineProperty(navigator, "sendBeacon", { value: undefined, configurable: true, writable: true });
  window.sessionStorage.clear();
  installPerformanceObserverMock();
});

describe("PageViewTracker web vitals & runtime error filtering", () => {
  it("ignores ResizeObserver loop ErrorEvents while recording real runtime errors", () => {
    mockUsePathname.mockReturnValue("/kitchen-lab/butcher");
    const view = render(<PageViewTracker />);

    act(() => {
      window.dispatchEvent(
        new ErrorEvent("error", {
          message: "ResizeObserver loop completed with undelivered notifications.",
          error: null,
        }),
      );
    });
    expect(postedInteractions().flat()).toEqual([]);

    act(() => {
      window.dispatchEvent(
        new ErrorEvent("error", {
          message: "Boom",
          error: new TypeError("Boom"),
        }),
      );
    });
    expect(postedInteractions().flat()).toContain("error:runtime:typeerror");
    view.unmount();
  });

  it("emits slow LCP on visible initial load and does not replay buffered LCP on SPA navigation", () => {
    mockUsePathname.mockReturnValue("/login");
    const view = render(<PageViewTracker />);

    const lcpObs = observed.find((o) => o.type === "largest-contentful-paint");
    expect(lcpObs?.buffered).toBe(true);

    act(() => {
      lcpObs?.callback({ getEntries: () => [{ startTime: 4200, duration: 0 }] });
    });
    expect(postedInteractions().flat()).toContain("perf:slow_lcp:/login:gt4000ms");

    observed = [];
    mockUsePathname.mockReturnValue("/recipes/abc");
    view.rerender(<PageViewTracker />);

    expect(observed.find((o) => o.type === "largest-contentful-paint")).toBeUndefined();
    const eventObs = observed.find((o) => o.type === "event");
    expect(eventObs?.buffered).toBe(false);
    view.unmount();
  });

  it("suppresses slow LCP when the page starts in a hidden background tab", () => {
    visibilityStateValue = "hidden";
    mockUsePathname.mockReturnValue("/login");
    const view = render(<PageViewTracker />);

    const lcpObs = observed.find((o) => o.type === "largest-contentful-paint");
    act(() => {
      lcpObs?.callback({ getEntries: () => [{ startTime: 6500, duration: 0 }] });
    });
    expect(postedInteractions().flat()).not.toContain("perf:slow_lcp:/login:gt4000ms");
    view.unmount();
  });
});
