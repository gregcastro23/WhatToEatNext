import { NextRequest } from "next/server";
import { GET, POST } from "../route";

const mockExecuteQuery = jest.fn();
const mockValidateAdmin = jest.fn();

jest.mock("@/lib/database/connection", () => ({
  executeQuery: (...args: unknown[]) => mockExecuteQuery(...args),
}));

jest.mock("@/lib/auth/validateRequest", () => ({
  validateAdminRequest: (...args: unknown[]) => mockValidateAdmin(...args),
}));

const OPT_IN_ROW = {
  id: "opt_1",
  restaurant_id: "partner_celestial_ramen",
  restaurant_name: "Celestial Ramen House",
  contact_email: "chef@celestialramen.com",
  role: "owner",
  signature_dishes_to_alchemize: ["Truffle Shoyu Ramen"],
  recipe_notes: "Crafted with 24-hr simmered broth",
  status: "approved",
  created_at: new Date().toISOString(),
};

function statusRequest(): NextRequest {
  return new NextRequest(
    "http://localhost:3000/api/restaurants/alchemize-opt-in?restaurantId=partner_celestial_ramen",
  );
}

describe("Restaurant Recipe Alchemization Opt-In API (/api/restaurants/alchemize-opt-in)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("GET /api/restaurants/alchemize-opt-in", () => {
    it("returns 400 when restaurantId is missing", async () => {
      const request = new NextRequest("http://localhost:3000/api/restaurants/alchemize-opt-in");
      const response = await GET(request);
      expect(response.status).toBe(400);
    });

    it("gives the public the partner status but no submissions or emails", async () => {
      mockValidateAdmin.mockResolvedValueOnce({ error: "not an admin" });
      mockExecuteQuery
        .mockResolvedValueOnce({ rows: [{ alchemize_opt_in: false }] })
        .mockResolvedValueOnce({ rows: [OPT_IN_ROW] });

      const response = await GET(statusRequest());
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(json.isAlchemizedPartner).toBe(false);
      expect(json.hasOptedIn).toBe(true);
      expect(json).not.toHaveProperty("optIns");
      expect(JSON.stringify(json)).not.toContain("chef@celestialramen.com");
      const [, [statusQuery]] = mockExecuteQuery.mock.calls;
      expect(statusQuery).not.toContain("contact_email");
    });

    it("gives an admin the submissions", async () => {
      mockValidateAdmin.mockResolvedValueOnce({ user: { userId: "admin_1" } });
      mockExecuteQuery
        .mockResolvedValueOnce({ rows: [{ alchemize_opt_in: true }] })
        .mockResolvedValueOnce({ rows: [OPT_IN_ROW] });

      const response = await GET(statusRequest());
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(json.isAlchemizedPartner).toBe(true);
      expect(json.optIns).toEqual([OPT_IN_ROW]);
    });
  });

  describe("POST /api/restaurants/alchemize-opt-in", () => {
    it("returns 400 on invalid email or missing role", async () => {
      const request = new NextRequest("http://localhost:3000/api/restaurants/alchemize-opt-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantId: "partner_celestial_ramen",
          restaurantName: "Celestial Ramen House",
          contactEmail: "invalid-email",
        }),
      });

      const response = await POST(request);
      expect(response.status).toBe(400);
    });

    it.each(["owner", "chef"])(
      "keeps an unverified %s opt-in pending and leaves the restaurant unlisted",
      async (role) => {
        mockExecuteQuery.mockResolvedValueOnce({
          rows: [{ ...OPT_IN_ROW, id: "opt_2", role, status: "pending" }],
        });

        const request = new NextRequest("http://localhost:3000/api/restaurants/alchemize-opt-in", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            restaurantId: "partner_sol_taqueria",
            restaurantName: "Sol & Luna Cantina",
            contactEmail: "chef@solcantina.com",
            role,
            status: "approved",
          }),
        });

        const response = await POST(request);
        const json = await response.json();

        expect(response.status).toBe(201);
        expect(json.message).toContain("awaiting verification");
        expect(mockExecuteQuery).toHaveBeenCalledTimes(1);
        const [[insert, params]] = mockExecuteQuery.mock.calls;
        expect(insert).toContain("'pending'");
        expect(insert).not.toMatch(/UPDATE\s+restaurants/i);
        expect(params).not.toContain("approved");
      },
    );
  });
});
