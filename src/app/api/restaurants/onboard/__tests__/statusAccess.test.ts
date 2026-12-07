/**
 * @jest-environment node
 *
 * A restaurant's onboarding status is visible to its owner and to an operator:
 * the admin role on an allowlisted address.
 */
import { NextRequest } from "next/server";
import { GET } from "@/app/api/restaurants/onboard/route";
import { ADMIN_EMAILS } from "@/lib/auth/adminEmails";

let mockSession: unknown = null;
jest.mock("@/lib/auth/auth", () => ({ auth: async () => mockSession }));
jest.mock("@/lib/database/connection", () => ({
  executeQuery: async () => ({ rows: [{ id: "r1", owner_user_id: "owner-1", name: "Solar Kitchen" }] }),
}));

const ALLOWLISTED = ADMIN_EMAILS.at(-1) ?? "";

async function readStatus(user: Record<string, string>): Promise<number> {
  mockSession = { user };
  const res = await GET(new NextRequest("http://localhost/api/restaurants/onboard?restaurantId=r1"));
  return res.status;
}

describe("GET /api/restaurants/onboard", () => {
  it("refuses an admin role on an address off the allow-list", async () => {
    expect(await readStatus({ id: "u2", email: "kitchen.admin@example.com", role: "admin" })).toBe(403);
  });

  it("allows an operator", async () => {
    expect(await readStatus({ id: "u3", email: ALLOWLISTED, role: "admin" })).toBe(200);
  });

  it("allows the restaurant's owner", async () => {
    expect(await readStatus({ id: "owner-1", email: "owner@example.com", role: "user" })).toBe(200);
  });

  it("refuses another signed-in user", async () => {
    expect(await readStatus({ id: "u4", email: ALLOWLISTED, role: "user" })).toBe(403);
  });
});
