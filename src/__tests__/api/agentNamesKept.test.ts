/**
 * @jest-environment node
 *
 * A request about an existing agent never replaces its stored name: Monica is
 * derived from that name, and a row holds only one construction. A sent name is
 * used only when the account is new, or has no name.
 */
const mockExecuteQuery = jest.fn();
const mockClientQuery = jest.fn();
jest.mock("@/lib/database", () => ({
  executeQuery: (...args: unknown[]) => mockExecuteQuery(...args),
  withTransaction: async (work: (client: unknown) => Promise<unknown>) =>
    work({ query: (...args: unknown[]) => mockClientQuery(...args) }),
}));

import { NextRequest } from "next/server";
import { POST as postAgentSync } from "@/app/api/internal/agent-sync/route";
import { POST as postDebit } from "@/app/api/economy/sync-debit/route";
import { userDatabase } from "@/services/userDatabaseService";

const TWIN = "planetary-moon-aries-5@agentic.alchm.kitchen";
const STORED = "Full Moon in Aries 5 Degree";
const SENT = "Moon in Aries 5 Degree";
const SECRET = "test-agent-names-secret";
const savedDatabaseUrl = process.env.DATABASE_URL;

type Row = Record<string, unknown>;

interface Account {
  exists: boolean;
  name: string | null;
  /** `users.name`, where it differs from the profile's name. */
  account?: string | null;
  profileRow?: boolean;
}

/** One account, as the database holds it, answering whichever statement asks. */
function wire({ exists, name, account = name, profileRow = true }: Account) {
  const respond = async (sql: string) => {
    if (/SELECT id FROM users WHERE email/.test(sql)) return { rows: exists ? [{ id: "agent-uuid" }] : [] };
    if (/SELECT\s+u\.id/.test(sql)) {
      return { rows: exists ? [{ id: "agent-uuid", profile_name: name }] : [] };
    }
    if (/AS kept_name/.test(sql)) return { rows: [{ kept_name: name ?? account }] };
    if (/UPDATE user_profiles AS p/.test(sql)) {
      return { rows: profileRow ? [{ name: name ?? account }] : [] };
    }
    if (/INSERT INTO users[\s\S]*RETURNING id,[\s\S]*AS profile_name/.test(sql)) {
      return { rows: [{ id: "agent-uuid", name: account, profile_name: name }] };
    }
    if (/SELECT name, natal_positions/.test(sql)) {
      return { rows: [{ name: name ?? SENT, natal_positions: [] }] };
    }
    if (/FROM token_transactions WHERE idempotency_key/.test(sql)) return { rows: [] };
    if (/SELECT spirit::text/.test(sql)) {
      return { rows: [{ spirit: "9", essence: "9", matter: "9", substance: "9" }] };
    }
    if (/SELECT u\.\*, up\.name as profile_name/.test(sql)) {
      return {
        rows: [
          {
            id: "agent-uuid",
            email: TWIN,
            role: "USER",
            is_active: true,
            is_agent: true,
            profile_name: name,
            created_at: new Date("2026-06-01T00:00:00Z"),
          },
        ],
      };
    }
    return { rows: [{ id: "agent-uuid", name }], rowCount: 1 };
  };
  mockExecuteQuery.mockImplementation(respond);
  mockClientQuery.mockImplementation(respond);
}

const calls = (): Array<[string, unknown[]]> =>
  [...mockExecuteQuery.mock.calls, ...mockClientQuery.mock.calls].map(([sql, params]) => [
    String(sql),
    Array.isArray(params) ? params : [],
  ]);

function statement(pattern: RegExp): [string, unknown[]] {
  const found = calls().find(([sql]) => pattern.test(sql));
  if (!found) throw new Error(`no statement matching ${String(pattern)}`);
  return found;
}

/** SQL with its layout collapsed, so statements can be compared as text. */
const flat = (sql: string): string =>
  sql.replace(/\s+/g, " ").replace(/\( /g, "(").replace(/ \)/g, ")");
/** A stored name counts only if it holds something other than whitespace. */
const nonBlank = (column: string): string =>
  `CASE WHEN ${column} ~ '[^[:space:]]' THEN ${column} END`;
const KEEPS_PROFILE_NAME = `name = COALESCE(${nonBlank("user_profiles.name")}, EXCLUDED.name)`;
const ACCOUNT_PROFILE_NAME =
  "(SELECT p.name FROM user_profiles p WHERE p.user_id = users.id AND p.name ~ '[^[:space:]]')";

const post = (path: string, body: Row) =>
  new NextRequest(`http://localhost${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "X-Sync-Secret": SECRET },
    body: JSON.stringify(body),
  });

beforeAll(() => {
  process.env.ALCHM_KITCHEN_SYNC_SECRET = SECRET;
  process.env.DATABASE_URL = "postgresql://mock:mock@localhost:5432/mock";
});
afterAll(() => {
  if (savedDatabaseUrl === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = savedDatabaseUrl;
});
beforeEach(() => jest.clearAllMocks());

describe("ensurePlanetaryAgent", () => {
  it.each([undefined, SENT])("keeps and classifies the stored name when sent %p", async (sent) => {
    wire({ exists: true, name: STORED });

    await userDatabase.ensurePlanetaryAgent(TWIN, sent);

    const [users] = statement(/INSERT INTO users/);
    expect(flat(users)).toContain(
      `name = COALESCE(${nonBlank("users.name")}, ${ACCOUNT_PROFILE_NAME}, EXCLUDED.name)`,
    );
    expect(flat(users)).toContain(
      `RETURNING id, ${nonBlank("name")} AS name, ${ACCOUNT_PROFILE_NAME} AS profile_name`,
    );
    const [profile, params] = statement(/INSERT INTO user_profiles/);
    expect(flat(profile)).toContain(KEEPS_PROFILE_NAME);
    expect(params.slice(1, 3)).toEqual([STORED, "two-body"]);
  });

  it("rolls back if the agent is named by someone else while it is classified", async () => {
    wire({ exists: false, name: null });
    const answer = mockClientQuery.getMockImplementation();
    mockClientQuery.mockImplementation(async (sql: string, params: unknown[]) =>
      /SELECT name, natal_positions/.test(sql)
        ? { rows: [{ name: STORED, natal_positions: [] }] }
        : answer?.(sql, params),
    );

    await expect(userDatabase.ensurePlanetaryAgent(TWIN, SENT)).rejects.toThrow("Failed to provision agent");
  });

  it("prefers the profile's name to the account's", async () => {
    wire({ exists: true, name: STORED, account: SENT });

    await userDatabase.ensurePlanetaryAgent(TWIN, SENT);

    expect(statement(/INSERT INTO user_profiles/)[1].slice(1, 3)).toEqual([STORED, "two-body"]);
  });

  it("uses the sent name for an agent that has none", async () => {
    wire({ exists: false, name: null });

    await userDatabase.ensurePlanetaryAgent(TWIN, SENT);

    expect(statement(/INSERT INTO user_profiles/)[1].slice(1, 3)).toEqual([SENT, "single-body"]);
  });
});

describe("POST /api/internal/agent-sync", () => {
  it.each([undefined, SENT, ""])("keeps and classifies the stored name when sent %p", async (sent) => {
    wire({ exists: true, name: STORED });

    const res = await postAgentSync(post("/api/internal/agent-sync", { email: TWIN, displayName: sent }));

    expect(res.status).toBe(200);
    const [users, userParams] = statement(/UPDATE users/);
    expect(flat(users)).toContain(`name = COALESCE(${nonBlank("name")}, $2)`);
    expect(flat(users)).toContain(`COALESCE(${nonBlank("profile->>'name'")}, $4::text)`);
    const read = flat(statement(/AS kept_name/)[0]);
    expect(read).toContain(
      `COALESCE(${nonBlank("up.name")}, ${nonBlank("u.name")}) AS kept_name`,
    );
    // The account row is held until the write, so the name read stays true.
    expect(read).toMatch(/FOR NO KEY UPDATE OF u$/);
    expect(userParams[1]).toBe(STORED);
    expect(String(userParams[2])).not.toContain(SENT);
    const [profile, params] = statement(/INSERT INTO user_profiles/);
    expect(flat(profile)).toContain(KEEPS_PROFILE_NAME);
    expect(params[1]).toBe(STORED);
    expect(params[9]).toBe("two-body");
  });

  it.each([
    [SENT, SENT],
    ["", "planetary-moon-aries-5"],
  ])("names a new agent sent %p as %p", async (sent, expected) => {
    wire({ exists: false, name: null });

    await postAgentSync(post("/api/internal/agent-sync", { email: TWIN, displayName: sent }));

    expect(statement(/INSERT INTO users/)[1][2]).toBe(expected);
    expect(statement(/INSERT INTO user_profiles/)[1][1]).toBe(expected);
  });

  it("names an existing agent whose stored names are blank", async () => {
    wire({ exists: true, name: null });

    await postAgentSync(post("/api/internal/agent-sync", { email: TWIN, displayName: SENT }));

    expect(statement(/UPDATE users/)[1][1]).toBe(SENT);
    const [, params] = statement(/INSERT INTO user_profiles/);
    expect([params[1], params[9]]).toEqual([SENT, "single-body"]);
  });
});

describe("POST /api/economy/sync-debit", () => {
  const body = {
    userEmail: TWIN,
    amounts: { spirit: 1 },
    idempotencyKey: "names-debit",
    metadata: { agentProfile: { name: SENT, bio: "bio" } },
  };

  it("neither renames an agent from the payload nor classifies the payload's name", async () => {
    wire({ exists: true, name: STORED });

    const res = await postDebit(post("/api/economy/sync-debit", body));

    expect(res.status).toBe(200);
    expect(flat(statement(/UPDATE users SET/)[0])).toContain(
      `name = COALESCE(${nonBlank("name")}, ${ACCOUNT_PROFILE_NAME}, $3, name)`,
    );
    const [, params] = statement(/UPDATE user_profiles SET/);
    expect(params[12]).toBe("two-body");
  });

  it("does not classify the payload's name when the stored one cannot be classified", async () => {
    wire({ exists: true, name: "Edgar Allan Poe" });

    await postDebit(post("/api/economy/sync-debit", { ...body, idempotencyKey: "names-debit-2" }));

    expect(statement(/UPDATE user_profiles SET/)[1][12]).toBeNull();
  });

  it("keeps a stored profile name that appears while it is provisioning", async () => {
    // The lookup finds no account, but another writer's profile is already there.
    wire({ exists: false, name: STORED });

    await postDebit(post("/api/economy/sync-debit", { ...body, idempotencyKey: "names-debit-3" }));

    expect(flat(statement(/INSERT INTO user_profiles/)[0])).toContain(KEEPS_PROFILE_NAME);
    expect(statement(/UPDATE user_profiles SET/)[1][12]).toBe("two-body");
  });

  it("gives a nameless profile the account's name, and classifies that one", async () => {
    wire({ exists: true, name: null, account: STORED });

    await postDebit(post("/api/economy/sync-debit", { ...body, idempotencyKey: "names-debit-4" }));

    const [fill, fillParams] = statement(/UPDATE user_profiles AS p/);
    expect(flat(fill)).toContain(
      `SET name = COALESCE(${nonBlank("p.name")}, (SELECT u.name FROM users u WHERE u.id = p.user_id AND p.monica_method IS NULL AND u.name ~ '[^[:space:]]'), p.name) WHERE p.user_id = $1 RETURNING ${nonBlank("p.name")} AS name`,
    );
    expect(fillParams).toEqual(["agent-uuid"]);
    // The account is named before the profile takes its name, and both before Monica.
    const order = [/UPDATE users SET/, /UPDATE user_profiles AS p/, /UPDATE user_profiles SET/].map(
      (pattern) => calls().findIndex(([sql]) => pattern.test(sql)),
    );
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(order).not.toContain(-1);
    expect(statement(/UPDATE user_profiles SET/)[1][12]).toBe("two-body");
  });

  it("writes no Monica when there is no profile row to hold the name", async () => {
    // A row created a moment later may carry another name.
    wire({ exists: true, name: null, profileRow: false });

    await postDebit(post("/api/economy/sync-debit", { ...body, idempotencyKey: "names-debit-6" }));

    const [, params] = statement(/UPDATE user_profiles SET/);
    expect([params[7], params[12]]).toEqual([null, null]);
  });

  it("treats a blank payload name as no name", async () => {
    wire({ exists: true, name: null });

    await postDebit(
      post("/api/economy/sync-debit", {
        ...body,
        idempotencyKey: "names-debit-5",
        metadata: { agentProfile: { name: " \t ", bio: "bio" } },
      }),
    );

    expect(calls().filter(([sql]) => /UPDATE users SET/.test(sql))).toEqual([]);
    expect(statement(/UPDATE user_profiles SET/)[1][12]).toBeNull();
  });
});
