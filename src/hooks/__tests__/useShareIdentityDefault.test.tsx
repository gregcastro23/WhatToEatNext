/** @jest-environment jsdom */

import { renderHook, waitFor } from "@testing-library/react";
import { installFetchMock } from "@/__tests__/helpers/fetchMock";
import { useShareIdentityDefault } from "../useShareIdentityDefault";

describe("useShareIdentityDefault", () => {
  it("skips fetching /api/user/identity when disabled and defaults to named", async () => {
    const fetchSpy = installFetchMock(jest.fn());
    const { result } = renderHook(() => useShareIdentityDefault({ enabled: false }));

    await waitFor(() => {
      expect(result.current.loaded).toBe(true);
    });
    expect(result.current.shareByDefault).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("fetches /api/user/identity when enabled and honors shareIdentity: false", async () => {
    const fetchSpy = installFetchMock(
      jest.fn(() =>
        Promise.resolve(
          new Response(JSON.stringify({ success: true, shareIdentity: false }), {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
        ),
      ),
    );
    const { result } = renderHook(() => useShareIdentityDefault({ enabled: true }));

    await waitFor(() => {
      expect(result.current.loaded).toBe(true);
    });
    expect(result.current.shareByDefault).toBe(false);
    expect(fetchSpy).toHaveBeenCalledWith("/api/user/identity");
  });
});
