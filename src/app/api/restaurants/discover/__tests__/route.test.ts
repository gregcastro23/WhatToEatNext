/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";
import { GET, POST } from "../route";

const mockDiscover = jest.fn();
const mockGetUserId = jest.fn();

jest.mock("@/services/restaurantDiscoveryService", () => ({
  discoverRestaurants: (...args: unknown[]) => mockDiscover(...args),
  emptyCosmicContext: () => ({}),
}));

jest.mock("@/lib/auth/validateRequest", () => ({
  getUserIdFromRequest: (...args: unknown[]) => mockGetUserId(...args),
}));

const BASE = "http://localhost:3000/api/restaurants/discover";

describe("whose favorites mark discovery results", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDiscover.mockResolvedValue({ restaurants: [] });
  });

  it.each([
    ["signed out", null, {}],
    ["signed in", "user_me", { userId: "user_me" }],
  ])("%s, a client-sent userId is ignored", async (_label, sessionUser, expected) => {
    mockGetUserId.mockResolvedValue(sessionUser);
    await GET(new NextRequest(`${BASE}?lat=40.7&lng=-74&userId=user_victim`));
    await POST(
      new NextRequest(BASE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ latitude: 40.7, longitude: -74, userId: "user_victim" }),
      }),
    );

    expect(mockDiscover).toHaveBeenCalledTimes(2);
    const [[fromQuery], [fromBody]] = mockDiscover.mock.calls;
    expect(fromQuery).toMatchObject(expected);
    expect(fromQuery.userId).toBe(sessionUser ?? undefined);
    expect(fromBody.userId).toBeUndefined();
  });
});
