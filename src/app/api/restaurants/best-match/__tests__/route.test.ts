/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";
import { GET } from "../route";

const mockBestMatch = jest.fn();
const mockGetUserId = jest.fn();

jest.mock("@/services/restaurantDiscoveryService", () => ({
  bestMatchRestaurants: (...args: unknown[]) => mockBestMatch(...args),
  emptyCosmicContext: () => ({}),
}));

jest.mock("@/lib/auth/validateRequest", () => ({
  getUserIdFromRequest: (...args: unknown[]) => mockGetUserId(...args),
}));

const BASE = "http://localhost:3000/api/restaurants/best-match";

function search(query: string): Promise<Response> {
  return GET(new NextRequest(`${BASE}?lat=40.7&lng=-74&${query}`));
}

describe("whose favorites mark best-match results", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Each answer names whom it was marked for, so a shared cache entry shows.
    mockBestMatch.mockImplementation(async ({ userId }: { userId?: string }) => ({
      restaurants: [{ id: `marked-for:${userId ?? "nobody"}` }],
      source: "google",
    }));
  });

  it("uses the signed-in user, never a userId from the query", async () => {
    mockGetUserId.mockResolvedValue("user_me");
    await search("cuisine=thai&userId=user_victim");
    expect(mockBestMatch).toHaveBeenCalledWith(expect.objectContaining({ userId: "user_me" }));
  });

  it("never answers one visitor from another user's cached results", async () => {
    mockGetUserId.mockResolvedValue("user_a");
    await search("cuisine=ramen");
    mockGetUserId.mockResolvedValue(null);
    const anonymous = await search("cuisine=ramen&userId=user_a");

    await expect(anonymous.json()).resolves.toMatchObject({
      restaurants: [{ id: "marked-for:nobody" }],
    });
    expect(mockBestMatch).toHaveBeenCalledTimes(2);
  });
});
