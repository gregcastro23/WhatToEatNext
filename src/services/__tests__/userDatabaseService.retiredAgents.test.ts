/**
 * @jest-environment node
 *
 * No writer in userDatabaseService may create an account for a retired
 * `moon-agent-<N>` address; an account that still exists keeps working.
 */
const mockWithTransaction = jest.fn();
const mockExecuteQuery = jest.fn();
jest.mock("@/lib/database", () => ({
  withTransaction: (...args: unknown[]) => mockWithTransaction(...args),
  executeQuery: (...args: unknown[]) => mockExecuteQuery(...args),
}));

import { RetiredAgentAddressError } from "@/lib/agents/retiredAgentAddresses";
import { userDatabase } from "@/services/userDatabaseService";

const RETIRED = "moon-agent-5@agentic.alchm.kitchen";
const savedDatabaseUrl = process.env.DATABASE_URL;

/** A transaction client over one account that exists or not; records every statement. */
function fakeTransaction(exists: boolean) {
  const statements: string[] = [];
  const state = { committed: false, written: "" };
  const client = {
    query: jest.fn(async (sql: string, params: unknown[] = []) => {
      statements.push(sql);
      if (/INSERT INTO user_profiles/.test(sql)) state.written = String(params[1]);
      if (/SELECT 1 FROM users/.test(sql)) return { rowCount: exists ? 1 : 0, rows: exists ? [{}] : [] };
      if (/SELECT name, natal_positions/.test(sql)) {
        return { rowCount: 1, rows: [{ name: state.written, natal_positions: [] }] };
      }
      if (/INSERT INTO users[\s\S]*ON CONFLICT \(email\) DO NOTHING/.test(sql)) {
        return { rowCount: exists ? 0 : 1, rows: exists ? [] : [{ id: "new-id" }] };
      }
      return { rowCount: 1, rows: [{ id: "agent-uuid" }] };
    }),
  };
  mockWithTransaction.mockImplementation(async (work: (c: unknown) => Promise<unknown>) => {
    const result = await work(client);
    state.committed = true;
    return result;
  });
  return { statements, state };
}

const existingRow = {
  id: "agent-uuid",
  email: RETIRED,
  password_hash: "AGENT_NO_LOGIN",
  role: "USER",
  is_active: true,
  is_agent: true,
  profile: {},
  profile_name: "Moon Agent 5",
  created_at: new Date("2026-06-01T00:00:00Z"),
};

beforeEach(() => {
  jest.clearAllMocks();
});

/** Runs first: the service keeps the database module once DATABASE_URL has been seen. */
describe("without a database", () => {
  it("does not create a retired agent in memory", async () => {
    expect(process.env.DATABASE_URL).toBeUndefined();

    await expect(userDatabase.ensurePlanetaryAgent(RETIRED, "Moon Agent 5")).rejects.toThrow(
      RetiredAgentAddressError,
    );
    await expect(
      userDatabase.createUser({ email: RETIRED, name: "Moon Agent 5" }),
    ).rejects.toThrow(RetiredAgentAddressError);
  });
});

describe("with a database", () => {
  beforeAll(() => {
    process.env.DATABASE_URL = "postgresql://mock:mock@localhost:5432/mock";
  });
  afterAll(() => {
    if (savedDatabaseUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = savedDatabaseUrl;
  });
  beforeEach(() => {
    mockExecuteQuery.mockResolvedValue({ rows: [existingRow] });
  });

  it("refuses to provision a retired agent that does not exist, writing nothing", async () => {
    const { statements, state } = fakeTransaction(false);

    await expect(userDatabase.ensurePlanetaryAgent(RETIRED, "Moon Agent 5")).rejects.toThrow(
      RetiredAgentAddressError,
    );

    expect(statements.filter((sql) => /INSERT|UPDATE/.test(sql) && !/FOR NO KEY UPDATE/.test(sql))).toEqual([]);
    expect(state.committed).toBe(false);
  });

  it("still refreshes a retired agent that exists, after holding it", async () => {
    const { statements } = fakeTransaction(true);

    await expect(userDatabase.ensurePlanetaryAgent(RETIRED, "Moon Agent 5")).resolves.toMatchObject({
      email: RETIRED,
    });

    expect(statements[0]).toMatch(/SELECT 1 FROM users[\s\S]*FOR NO KEY UPDATE/);
    expect(statements.some((sql) => /INSERT INTO users/.test(sql))).toBe(true);
  });

  it("does not check other agents", async () => {
    const { statements } = fakeTransaction(false);

    await userDatabase.ensurePlanetaryAgent("planetary-moon-aries-5@agentic.alchm.kitchen", "Moon Aries 5");

    expect(statements.some((sql) => /FOR NO KEY UPDATE/.test(sql))).toBe(false);
  });

  it("refuses to create a retired account through createUser, writing nothing", async () => {
    const { statements, state } = fakeTransaction(false);

    await expect(userDatabase.createUser({ email: RETIRED, name: "Moon Agent 5" })).rejects.toThrow(
      RetiredAgentAddressError,
    );

    expect(statements.filter((sql) => /INSERT/.test(sql))).toEqual([]);
    expect(state.committed).toBe(false);
  });

  it("returns an existing retired account from createUser", async () => {
    fakeTransaction(true);

    await expect(userDatabase.createUser({ email: RETIRED, name: "Moon Agent 5" })).resolves.toMatchObject({
      email: RETIRED,
    });
  });
});
