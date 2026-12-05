/**
 * `parseAdminGrantResponse` against the shapes of
 * POST /api/admin/users/[userId]/grant: `TokenBalances` carries more keys than
 * the modal shows, and a failed read of balances is `null`, never zeros.
 */
import type { TokenBalances } from "@/types/economy";
import { parseAdminGrantResponse } from "../adminGrantWireParser";

const balances: TokenBalances = {
  spirit: 12.5,
  essence: 3,
  matter: 0,
  substance: 7.25,
  lastDailyClaimAt: null,
  lastDailyClaimAgentsAt: "2026-11-27T00:30:00.000Z",
  updatedAt: "2026-11-27T00:30:00.000Z",
};

const wire = (body: unknown): unknown => {
  const parsed: unknown = JSON.parse(JSON.stringify(body));
  return parsed;
};

describe("parseAdminGrantResponse", () => {
  it("reads a credited grant's balances and counts", () => {
    const body = wire({ success: true, result: "credited", balances, written: 4, requested: 4 });
    expect(parseAdminGrantResponse(body)).toStrictEqual({
      success: true,
      result: "credited",
      balances: { spirit: 12.5, essence: 3, matter: 0, substance: 7.25 },
      written: 4,
      requested: 4,
    });
  });

  it("keeps unreadable balances null on a replay", () => {
    expect(parseAdminGrantResponse(wire({ success: true, result: "replayed", balances: null }))).toStrictEqual({
      success: true,
      result: "replayed",
      balances: null,
    });
  });

  it("reads a rolled-back grant's message", () => {
    const body = { success: false, result: "failed", code: "23503", constraint: "fk", message: "No tokens were credited." };
    expect(parseAdminGrantResponse(wire(body))).toStrictEqual({
      success: false,
      result: "failed",
      message: "No tokens were credited.",
    });
  });

  it("reads null and non-objects as a failure without throwing", () => {
    expect(parseAdminGrantResponse(JSON.parse("null"))).toStrictEqual({ success: false });
    expect(parseAdminGrantResponse("ok")).toStrictEqual({ success: false });
  });

  it("shows no balances rather than zeros when one is missing or infinite", () => {
    const partial = { spirit: 1, essence: 2, matter: 3 };
    expect(parseAdminGrantResponse({ success: true, balances: partial }).balances).toBeUndefined();
    const infinite: unknown = JSON.parse('{"success":true,"balances":{"spirit":1e999,"essence":1,"matter":1,"substance":1}}');
    expect(parseAdminGrantResponse(infinite).balances).toBeUndefined();
  });

  it.each(["false", "yes", 1, {}])("reads success %j as a failure: only the boolean true counts", (success) => {
    expect(parseAdminGrantResponse({ success, message: "refused" }).success).toBe(false);
  });

  it("invents no outcome for an unknown result", () => {
    expect(parseAdminGrantResponse({ success: true, result: "granted" }).result).toBeUndefined();
  });
});
