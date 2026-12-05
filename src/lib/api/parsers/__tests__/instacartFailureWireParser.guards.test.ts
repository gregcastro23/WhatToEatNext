/**
 * `readInstacartFailureDetail` against the proxy routes' refusals, whose
 * `details` is a string upstream and zod issues on a 400.
 */
import { InstacartShoppingListBodySchema } from "@/lib/validation/apiSchemas";
import { readInstacartFailureDetail } from "../instacartFailureWireParser";

describe("readInstacartFailureDetail", () => {
  it("returns zod issues as sent on a refused shopping list", () => {
    const refused = InstacartShoppingListBodySchema.safeParse({ line_items: "none" });
    if (refused.success) throw new Error("the schema accepted a bad body");
    const body: unknown = JSON.parse(JSON.stringify({ error: "No items provided", details: refused.error.issues }));
    expect(readInstacartFailureDetail(body, 400)).toStrictEqual(JSON.parse(JSON.stringify(refused.error.issues)));
  });

  it("prefers details, then error", () => {
    expect(readInstacartFailureDetail({ details: "Bad key", error: "x" }, 401)).toBe("Bad key");
    expect(readInstacartFailureDetail({ details: "", error: "Too many requests" }, 429)).toBe("Too many requests");
  });

  it("names the status when there is no usable body", () => {
    for (const body of [JSON.parse("null"), "text", [], {}, { message: "m" }]) {
      expect(readInstacartFailureDetail(body, 502)).toBe("HTTP 502");
    }
  });

  it("passes an overflowing number through as JSON.parse delivers it", () => {
    expect(readInstacartFailureDetail(JSON.parse('{"details":1e999}'), 500)).toBe(Number.POSITIVE_INFINITY);
  });
});
