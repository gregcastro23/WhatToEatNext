/**
 * @jest-environment node
 */
import {
  RetiredAgentAddressError,
  assertNotCreatingRetiredAgent,
  isRetiredAgentEmail,
} from "../retiredAgentAddresses";

describe("isRetiredAgentEmail", () => {
  it.each([
    "moon-agent-0@agentic.alchm.kitchen",
    "moon-agent-29@agentic.alchm.kitchen",
    "moon-agent-100@agentic.alchm.kitchen",
    "moon-agent-359@agentic.alchm.kitchen",
    "  Moon-Agent-5@Agentic.Alchm.Kitchen ",
    "moon-agent-5@agents.alchm.kitchen",
  ])("covers %s", (email) => {
    expect(isRetiredAgentEmail(email)).toBe(true);
  });

  it.each([
    "moon-agent-360@agentic.alchm.kitchen",
    "moon-agent-005@agentic.alchm.kitchen",
    "moon-agent-@agentic.alchm.kitchen",
    "xmoon-agent-5@agentic.alchm.kitchen",
    "planetary-moon-aries-5@agentic.alchm.kitchen",
    "moon-phase-full-5@agentic.alchm.kitchen",
    "moon-agent-5@alchm.kitchen",
    "moon-agent-5@agentic.alchm.kitchen.example",
  ])("leaves %s alone", (email) => {
    expect(isRetiredAgentEmail(email)).toBe(false);
  });
});

describe("assertNotCreatingRetiredAgent", () => {
  const client = (rows: unknown[]) => ({ query: jest.fn(async () => ({ rows })) });

  it("asks nothing about other addresses", async () => {
    const db = client([]);
    await expect(
      assertNotCreatingRetiredAgent(db, "planetary-moon-aries-5@agentic.alchm.kitchen"),
    ).resolves.toBeUndefined();
    expect(db.query).not.toHaveBeenCalled();
  });

  it("refuses to create a retired account", async () => {
    const attempt = assertNotCreatingRetiredAgent(client([]), "moon-agent-5@agentic.alchm.kitchen");

    await expect(attempt).rejects.toThrow(RetiredAgentAddressError);
    await expect(attempt).rejects.toMatchObject({
      agentEmail: "moon-agent-5@agentic.alchm.kitchen",
    });
  });

  it("allows an account that still exists, and holds it until the write commits", async () => {
    const db = client([{ "?column?": 1 }]);

    await expect(
      assertNotCreatingRetiredAgent(db, "moon-agent-5@agentic.alchm.kitchen"),
    ).resolves.toBeUndefined();
    expect(db.query).toHaveBeenCalledWith(
      expect.stringMatching(/FROM users WHERE email = \$1\s+FOR NO KEY UPDATE/),
      ["moon-agent-5@agentic.alchm.kitchen"],
    );
  });
});
