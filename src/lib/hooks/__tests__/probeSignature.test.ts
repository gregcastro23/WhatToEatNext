/**
 * @jest-environment node
 */
import { isSignedProbe, signProbe } from "../probeSignature";

const SECRET = "test-cron-secret";
const NOW = 1_800_000_000_000;

describe("probe signatures", () => {
  it("accepts a signature made with the same secret within five minutes either way", () => {
    for (const skew of [0, 299_000, -299_000]) {
      expect(isSignedProbe(signProbe(SECRET, NOW + skew), SECRET, NOW)).toBe(true);
    }
  });

  it.each([
    ["too old", signProbe(SECRET, NOW - 301_000)],
    ["too far ahead", signProbe(SECRET, NOW + 301_000)],
    ["signed with another secret", signProbe("another-secret", NOW)],
    ["re-timed", signProbe(SECRET, NOW).replace(String(NOW), String(NOW + 1))],
    ["written another way", signProbe(SECRET, NOW).replace(String(NOW), "1.8e12")],
    ["cut short", signProbe(SECRET, NOW).slice(0, -1)],
    ["without a time", signProbe(SECRET, NOW).split(".")[1] ?? ""],
    ["empty", ""],
  ])("refuses a signature that is %s", (_label, signature) => {
    expect(isSignedProbe(signature, SECRET, NOW)).toBe(false);
  });

  it("refuses everything without a configured secret", () => {
    expect(isSignedProbe(signProbe("", NOW), "", NOW)).toBe(false);
    expect(isSignedProbe(signProbe(SECRET, NOW), undefined, NOW)).toBe(false);
    expect(isSignedProbe(null, SECRET, NOW)).toBe(false);
  });
});
