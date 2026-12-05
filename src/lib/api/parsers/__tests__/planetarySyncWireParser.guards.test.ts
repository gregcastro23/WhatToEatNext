import { parsePlanetarySyncRefusal } from "../planetarySyncWireParser";

describe("parsePlanetarySyncRefusal", () => {
  it("reads the FastAPI producer shape, preferring detail over message", () => {
    expect(parsePlanetarySyncRefusal('{"detail":"Unauthorized"}')).toBe(
      "Unauthorized",
    );
    expect(parsePlanetarySyncRefusal('{"message":"Upstream failed"}')).toBe(
      "Upstream failed",
    );
    expect(
      parsePlanetarySyncRefusal('{"detail":"first","message":"second"}'),
    ).toBe("first");
  });

  it("renders a request-validation list as the failure line prints it", () => {
    const body = JSON.stringify({
      detail: [{ loc: ["body", "email"], msg: "field required" }],
    });
    expect(parsePlanetarySyncRefusal(body)).toBe("[object Object]");
  });

  it("keeps a non-JSON body as the reason", () => {
    expect(parsePlanetarySyncRefusal("Bad Gateway")).toBe("Bad Gateway");
    expect(parsePlanetarySyncRefusal('{"detail":')).toBe('{"detail":');
  });

  it("gives no reason for a body that parses to null", () => {
    expect(JSON.parse("null")).toBeNull();
    expect(parsePlanetarySyncRefusal("null")).toBeUndefined();
  });

  it("gives no reason for empty and non-object bodies", () => {
    expect(parsePlanetarySyncRefusal("")).toBeUndefined();
    expect(parsePlanetarySyncRefusal('"text"')).toBeUndefined();
    expect(parsePlanetarySyncRefusal("42")).toBeUndefined();
    expect(parsePlanetarySyncRefusal('["detail"]')).toBeUndefined();
    expect(parsePlanetarySyncRefusal("{}")).toBeUndefined();
  });

  it("renders an overflowing number as JSON.parse delivers it", () => {
    expect(parsePlanetarySyncRefusal('{"detail":1e999}')).toBe("Infinity");
  });

  it("falls through a null detail but keeps falsy reasons", () => {
    expect(parsePlanetarySyncRefusal('{"detail":null,"message":"m"}')).toBe("m");
    expect(parsePlanetarySyncRefusal('{"detail":"","message":"m"}')).toBe("");
    expect(parsePlanetarySyncRefusal('{"detail":0}')).toBe("0");
    expect(
      parsePlanetarySyncRefusal('{"detail":null,"message":null}'),
    ).toBeUndefined();
  });

  it("invents nothing when the producer shape is mutated", () => {
    expect(
      parsePlanetarySyncRefusal('{"details":"Unauthorized"}'),
    ).toBeUndefined();
  });

  it("never throws on a reason that has no text form", () => {
    expect(
      parsePlanetarySyncRefusal('{"detail":{"toString":1}}'),
    ).toBeUndefined();
  });
});
