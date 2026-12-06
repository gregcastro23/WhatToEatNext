/**
 * @jest-environment node
 *
 * A saved recipe opens by id for its signed-in owner, and for anyone when an
 * agent account owns it. Notes go to the owner only.
 */
import { isJsonRecord } from "@/lib/api/json";
import { GET } from "../route";

const OWNER = "11111111-1111-4111-8111-111111111111";
const AGENT = "22222222-2222-4222-8222-222222222222";
const EXEMPT = "33333333-3333-4333-8333-333333333333";
const HUMAN_ROW = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const AGENT_ROW = "bbbbbbbb-bbbb-5bbb-8bbb-bbbbbbbbbbbb";
const EXEMPT_ROW = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

const mockRows = [
  { id: HUMAN_ROW, userId: OWNER, email: "person@example.com" },
  { id: AGENT_ROW, userId: AGENT, email: "Leonardo-Da-Vinci@Agentic.alchm.kitchen" },
  { id: EXEMPT_ROW, userId: EXEMPT, email: "greg-castro-1991@agentic.alchm.kitchen" },
];

const mockQuery = jest.fn<Promise<{ rows: unknown[] }>, [string, unknown[]]>();
/** Applies the statement's own owner and agent-account conditions, as PostgreSQL would. */
function selectRow(sql: string, params: unknown[]): { rows: unknown[] } {
  const [id, viewer, pattern, exempt] = params;
  const row = mockRows.find((candidate) => candidate.id === id);
  if (!row) return { rows: [] };
  const owner = row.userId === viewer;
  const email = row.email.toLowerCase();
  const agent =
    typeof pattern === "string" && email.endsWith(pattern.slice(1)) && !(sql.includes("<> $4") && email === exempt);
  const guarded = sql.includes("r.user_id::text = $2") && sql.includes("LIKE $3");
  if (guarded && !owner && !agent) return { rows: [] };
  const found = {
    id: row.id,
    name: "Stew",
    cuisine: null,
    payload: { notes: "payload note", description: "Warm" },
    notes: "private note",
    is_owner: owner,
  };
  return { rows: [found] };
}
jest.mock("@/lib/database/connection", () => ({
  executeQuery: (sql: string, params: unknown[]) => mockQuery(sql, params),
}));
const mockAuth = jest.fn<Promise<{ user: { id: string } } | null>, []>();
jest.mock("@/lib/auth/auth", () => ({ auth: () => mockAuth() }));

const signedIn = (id: string) => mockAuth.mockResolvedValue({ user: { id } });

function read(query: string, headers: Record<string, string> = {}): Promise<Response> {
  return GET(new Request(`https://alchm.kitchen/api/recipes/custom?${query}`, { headers }));
}

async function bodyOf(response: Response): Promise<Record<string, unknown>> {
  const body: unknown = await response.json();
  if (!isJsonRecord(body)) throw new Error("expected JSON object body");
  return body;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockQuery.mockImplementation(async (sql: string, params: unknown[]) => selectRow(sql, params));
  mockAuth.mockResolvedValue(null);
  jest.spyOn(console, "warn").mockImplementation(() => {});
});

describe("GET /api/recipes/custom", () => {
  it.each([
    ["signed out", () => {}],
    ["another account", () => signedIn(AGENT)],
    ["a signed-in session without an id", () => signedIn("")],
    ["a failing session check", () => mockAuth.mockRejectedValue(new Error("auth down"))],
  ])("answers not found for a person's recipe to %s", async (_case, session) => {
    session();

    const response = await read(`id=${HUMAN_ROW}`);

    expect(response.status).toBe(404);
    expect(JSON.stringify(await bodyOf(response))).not.toContain("note");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it("gives the owner the recipe and notes", async () => {
    signedIn(OWNER);

    const response = await read(`id=${HUMAN_ROW}`);

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await bodyOf(response)).toMatchObject({ success: true, recipe: { id: HUMAN_ROW, notes: "payload note" } });
  });

  it("opens an agent account's recipe to anyone, without notes", async () => {
    const response = await read(`id=${AGENT_ROW}`);

    expect(response.status).toBe(200);
    const body = await bodyOf(response);
    expect(body).toMatchObject({ recipe: { description: "Warm" } });
    expect(JSON.stringify(body)).not.toContain("note");
  });

  it("keeps the account treated as a real person private", async () => {
    expect((await read(`id=${EXEMPT_ROW}`)).status).toBe(404);
    signedIn(EXEMPT);
    expect((await read(`id=${EXEMPT_ROW}`)).status).toBe(200);
  });

  it("takes the viewer only from the session", async () => {
    const response = await read(`id=${HUMAN_ROW}&userId=${OWNER}`, { "x-user-id": OWNER });

    expect(response.status).toBe(404);
  });

  it.each(["cosmic-123", "1; DROP", "aaaaaaaa"])("answers not found for the id %s without a query", async (id) => {
    const response = await read(`id=${encodeURIComponent(id)}`);

    expect(response.status).toBe(404);
    expect(mockQuery).not.toHaveBeenCalled();
  });
});
