/**
 * @jest-environment node
 *
 * `scripts/sync-agentic-users.ts` provisions agent accounts from the agents
 * service's roster. It must not create a retired `moon-agent-<N>` one; an
 * account that still exists is synced as before.
 */
const mockExecuteQuery = jest.fn();
jest.mock("../../../src/lib/database/connection", () => ({
  executeQuery: (...args: unknown[]) => mockExecuteQuery(...args),
  closeDatabase: jest.fn(),
}));

import { main } from "../../sync-agentic-users";

const RETIRED = "moon-agent-5@agentic.alchm.kitchen";
const KEPT = "moon-agent-6@agentic.alchm.kitchen";
const OTHER = "leonardo-da-vinci@agentic.alchm.kitchen";
const realFetch = globalThis.fetch;

const roster = [
  { id: "moon-agent-5", name: "Moon Agent 5" },
  { id: "moon-agent-6", name: "Moon Agent 6" },
  { id: "leonardo-da-vinci", name: "Leonardo da Vinci" },
];

/** Only `moon-agent-6` has an account. */
async function answer(sql: string, params: unknown[] = []) {
  if (/SELECT id, is_agent FROM users/.test(sql)) {
    return { rows: params[0] === KEPT ? [{ id: "kept-id", is_agent: true }] : [] };
  }
  if (/AS has_balance/.test(sql)) return { rows: [{ has_balance: true, has_ledger: true }] };
  return { rows: [{ credited_axes: 0, ledger_without_balance: false, invalid_quantities: false }] };
}

const created = (): unknown[] =>
  mockExecuteQuery.mock.calls
    .filter(([sql]) => /INSERT INTO users/.test(String(sql)))
    .map(([, params]) => (params as unknown[])[1]);

let log: jest.SpyInstance;
let warn: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  mockExecuteQuery.mockImplementation(answer);
  globalThis.fetch = jest.fn(async (url: unknown) =>
    String(url).endsWith("/api/agents")
      ? new Response(JSON.stringify({ agents: roster }), { status: 200 })
      : new Response("{}", { status: 404 }),
  );
  log = jest.spyOn(console, "log").mockImplementation(() => undefined);
  warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {
  log.mockRestore();
  warn.mockRestore();
});
afterAll(() => {
  globalThis.fetch = realFetch;
});

const printed = (): string => [...log.mock.calls, ...warn.mock.calls].flat().join("\n");

it("creates no account for a retired address, even when asked for it by slug", async () => {
  await main(["--slug=moon-agent-5"]);

  expect(created()).toEqual([]);
  expect(mockExecuteQuery.mock.calls.every(([sql]) => /^\s*SELECT/.test(String(sql)))).toBe(true);
  expect(printed()).toContain(`Skipping ${RETIRED}`);
});

it("still syncs a retired account that exists, and creates other agents", async () => {
  await main([]);

  expect(created()).toEqual([OTHER]);
  const updated = mockExecuteQuery.mock.calls.find(([sql]) => /UPDATE users/.test(String(sql)));
  expect((updated?.[1] as unknown[])[3]).toBe("kept-id");
  expect(printed()).toContain("SkippedRetired: 1");
});

it("reads its flags from the command line", async () => {
  const argv = process.argv;
  process.argv = ["bun", "sync-agentic-users", "--dry-run"];
  try {
    await main();
  } finally {
    process.argv = argv;
  }

  expect(created()).toEqual([]);
  expect(printed()).toContain("Dry-run summary");
});

it("reports the refusal in a dry run instead of a planned insert", async () => {
  await main(["--dry-run"]);

  expect(printed()).toContain(`Skipping ${RETIRED}`);
  expect(printed()).not.toContain(`-> ${RETIRED}`);
  expect(printed()).toContain(`WOULD INSERT Leonardo da Vinci`);
});
