/**
 * TokenGate treats any body without `success === true` as "locked" and never
 * rejects one, so this parser must never throw on an object and must only keep
 * a field that has the type TokenGate reads it as.
 */
import { parseTokenGateResponse } from "../tokenGateParser";

describe("parseTokenGateResponse", (): void => {
  it("keeps a full success body", (): void => {
    const body = { success: true, hasAccess: true, item: { isOneTime: true }, extra: "ignored" };
    expect(parseTokenGateResponse(body)).toEqual({ success: true, hasAccess: true, item: { isOneTime: true } });
  });

  it("keeps a refusal and its message", (): void => {
    expect(parseTokenGateResponse({ success: false, message: "Insufficient balance" })).toEqual({
      success: false,
      message: "Insufficient balance",
    });
  });

  it("drops fields of the wrong type instead of coercing them", (): void => {
    const out = parseTokenGateResponse({ success: "true", hasAccess: 1, message: 4, item: { isOneTime: null } });
    expect(out).toEqual({ item: {} });
    // control: the same keys with the right types are all kept
    expect(parseTokenGateResponse({ success: true, hasAccess: false, message: "m", item: { isOneTime: false } })).toEqual({
      success: true,
      hasAccess: false,
      message: "m",
      item: { isOneTime: false },
    });
  });

  it("keeps the quoted price on the item and the re-quote on a refusal", (): void => {
    const price = { spirit: 0, essence: 11.54, matter: 11.54, substance: 0 };
    expect(parseTokenGateResponse({ success: true, hasAccess: false, item: { isOneTime: true, liveCost: price } })).toEqual({
      success: true,
      hasAccess: false,
      item: { isOneTime: true, liveCost: price },
    });
    expect(parseTokenGateResponse({ success: false, reason: "price_changed", message: "m", liveCost: price })).toEqual({
      success: false,
      reason: "price_changed",
      message: "m",
      liveCost: price,
    });
  });

  it.each([
    ["a missing axis", { spirit: 0, essence: 11.54, matter: 11.54 }],
    ["a negative axis", { spirit: 0, essence: -1, matter: 11.54, substance: 0 }],
    ["a string amount", { spirit: 0, essence: "11.54", matter: 11.54, substance: 0 }],
    ["a non-finite amount", { spirit: 0, essence: Number.POSITIVE_INFINITY, matter: 11.54, substance: 0 }],
    ["an array", [0, 11.54, 11.54, 0]],
  ])("drops a price with %s rather than show a wrong one", (_label, liveCost): void => {
    expect(parseTokenGateResponse({ success: true, liveCost, item: { liveCost } })).toEqual({ success: true, item: {} });
  });

  it("drops a non-string reason", (): void => {
    expect(parseTokenGateResponse({ success: false, reason: 409 })).toEqual({ success: false });
  });

  it.each([[null], [[]], ["text"], [7], [undefined]])("reads a non-object body (%j) as locked, without throwing", (value): void => {
    expect(parseTokenGateResponse(value)).toEqual({});
  });
});
