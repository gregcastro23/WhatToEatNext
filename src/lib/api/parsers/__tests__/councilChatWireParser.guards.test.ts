/**
 * `parseCouncilChatResponse` against POST /api/agents/council-chat, which
 * answers `chatWithCouncil`'s result. The live path copies upstream values
 * unchecked, so a turn that cannot be rendered is dropped and counted.
 */
import type { CouncilChatResult } from "@/lib/agents/planetaryAgentsGateway";
import { parseCouncilChatResponse } from "../councilChatWireParser";

const result: CouncilChatResult = {
  sessionId: "session-1",
  summary: "The council agrees.",
  status: "live",
  responses: [
    { agentId: "mars", agentName: "Mars", content: "Add heat.", consensusWeight: 0.85, element: "Fire" },
    { agentId: "moon", agentName: "Moon", content: "Add broth.", consensusWeight: 0.6 },
  ],
};

const received = (body: unknown): unknown => {
  const parsed: unknown = JSON.parse(JSON.stringify(body));
  return parsed;
};

describe("parseCouncilChatResponse", () => {
  it("keeps every turn as sent, with the summary and session", () => {
    expect(parseCouncilChatResponse(received(result))).toStrictEqual({
      responses: result.responses,
      dropped: 0,
      summary: result.summary,
      sessionId: result.sessionId,
    });
  });

  it("reads a null body as no turns", () => {
    expect(parseCouncilChatResponse(JSON.parse("null"))).toStrictEqual({ responses: [], dropped: 0 });
  });

  it("drops and counts only the turns a render would break on", () => {
    const body: unknown = JSON.parse(
      '{"responses":[{"agentId":"a","agentName":"A","content":"x","consensusWeight":1e999},' +
        '{"agentId":"b","agentName":"B","consensusWeight":0.5},' +
        '{"content":"y","consensusWeight":0.5},' +
        '{"agentId":"d","agentName":"D","content":"z","consensusWeight":0.5}]}',
    );
    const parsed = parseCouncilChatResponse(body);
    expect(parsed.responses.map((turn) => turn.agentId)).toEqual(["d"]);
    expect(parsed.dropped).toBe(3);
  });

  it("lets a turn with only a name or only an id borrow the other", () => {
    const sent = [
      { agentName: "Venus", content: "x", consensusWeight: 0.5 },
      { agentId: "saturn", content: "y", consensusWeight: 0.5 },
    ];
    expect(parseCouncilChatResponse(received({ responses: sent })).responses).toStrictEqual([
      { agentId: "Venus", agentName: "Venus", content: "x", consensusWeight: 0.5 },
      { agentId: "saturn", agentName: "saturn", content: "y", consensusWeight: 0.5 },
    ]);
  });

  it("invents nothing when the shape is mutated", () => {
    expect(parseCouncilChatResponse({ response: result.responses, sessionId: 4 })).toStrictEqual({
      responses: [],
      dropped: 0,
    });
  });
});
