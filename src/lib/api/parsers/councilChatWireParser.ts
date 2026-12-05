/**
 * Wire parser for POST /api/agents/council-chat, read by the Planetary Council panel.
 *
 * Producer: `src/app/api/agents/council-chat/route.ts:95-100` answers
 * `{ responses, summary, sessionId, status }` from `chatWithCouncil`, whose
 * `CouncilChatResult` (`src/lib/agents/planetaryAgentsGateway.ts:139-150`) requires
 * `agentId`, `agentName`, `content` and `consensusWeight` on every turn. The live
 * path (:566-573) copies upstream values unchecked, so each turn is verified here.
 *
 * Turns that pass are returned as sent (`element` rides along). A turn missing only
 * `agentId` or only `agentName` borrows the other, as the gateway does for a missing
 * name; a turn without text or a finite weight is dropped and counted.
 *
 * @file src/lib/api/parsers/councilChatWireParser.ts
 */

import { isPlainObject, readFiniteNumber, readString } from "./wirePrimitives";

export interface CouncilTurn {
  agentId: string;
  agentName: string;
  content: string;
  consensusWeight: number;
}

export interface CouncilChatResponse {
  responses: CouncilTurn[];
  /** Turns sent that could not be rendered. */
  dropped: number;
  summary?: string;
  sessionId?: string;
}

function isCouncilTurn(value: unknown): value is CouncilTurn {
  return (
    isPlainObject(value) &&
    typeof value.agentId === "string" &&
    typeof value.agentName === "string" &&
    typeof value.content === "string" &&
    readFiniteNumber(value.consensusWeight) !== undefined
  );
}

function withBorrowedName(value: unknown): unknown {
  if (!isPlainObject(value)) return value;
  const name = readString(value.agentName) ?? readString(value.agentId);
  const id = readString(value.agentId) ?? name;
  return name === undefined ? value : { ...value, agentId: id, agentName: name };
}

export function parseCouncilChatResponse(raw: unknown): CouncilChatResponse {
  if (!isPlainObject(raw)) return { responses: [], dropped: 0 };
  const sent: unknown[] = Array.isArray(raw.responses) ? raw.responses : [];
  const responses = sent.map(withBorrowedName).filter(isCouncilTurn);
  const summary = readString(raw.summary);
  const sessionId = readString(raw.sessionId);
  return {
    responses,
    dropped: sent.length - responses.length,
    ...(summary !== undefined ? { summary } : {}),
    ...(sessionId !== undefined ? { sessionId } : {}),
  };
}
