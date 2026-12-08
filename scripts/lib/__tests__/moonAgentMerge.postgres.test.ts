/**
 * @jest-environment node
 *
 * Runs `scripts/mergeMoonAgents.ts` end to end against a disposable local
 * PostgreSQL, whose public schema it drops and rebuilds. Skipped unless
 * MOON_MERGE_TEST_DATABASE_URL names a loopback `moon_merge_test*` database:
 *
 *   createdb moon_merge_test
 *   MOON_MERGE_TEST_DATABASE_URL=postgresql://localhost/moon_merge_test \
 *     JEST_HEAVY_GATES=1 bun run jest --runInBand scripts/lib/__tests__/moonAgentMerge
 *
 * The tables are declared as production has them, for the columns the merge reads
 * (`database/init` cannot build a database from nothing).
 */
import { spawn, spawnSync } from "node:child_process";
import { Client } from "pg";

const databaseUrl = process.env.MOON_MERGE_TEST_DATABASE_URL;
const suite = databaseUrl ? describe : describe.skip;

const SCHEMA = `
  DROP SCHEMA IF EXISTS public CASCADE;
  CREATE SCHEMA public;
  CREATE TYPE user_role AS ENUM ('USER', 'ADMIN');
  CREATE TYPE subscription_tier AS ENUM ('free', 'premium', 'pa_agent');
  CREATE TYPE subscription_status AS ENUM ('active', 'past_due', 'canceled', 'trialing', 'incomplete', 'unpaid');
  CREATE TABLE users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email varchar(255) NOT NULL UNIQUE,
    password_hash varchar(255) NOT NULL DEFAULT 'not-a-password',
    role user_role NOT NULL DEFAULT 'USER',
    is_active boolean NOT NULL DEFAULT true,
    profile jsonb NOT NULL DEFAULT '{}',
    legacy_roles text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    last_login_at timestamptz,
    login_count integer NOT NULL DEFAULT 0,
    is_agent boolean NOT NULL DEFAULT false,
    "emailVerified" timestamptz,
    privy_did varchar(255) UNIQUE,
    wallet_address text
  );
  ALTER TABLE users DROP COLUMN legacy_roles;
  CREATE TABLE user_profiles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    name varchar(255),
    natal_positions jsonb DEFAULT '[]',
    monica_constant numeric(12,6),
    monica_single numeric(12,6),
    monica_method text,
    updated_at timestamptz DEFAULT now(),
    CONSTRAINT monica_constant_single_body_only
      CHECK (monica_constant IS NULL OR monica_method = 'single-body')
  );
  CREATE TABLE user_subscriptions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tier subscription_tier NOT NULL DEFAULT 'free',
    status subscription_status NOT NULL DEFAULT 'active',
    stripe_customer_id varchar(255),
    stripe_subscription_id varchar(255) UNIQUE,
    current_period_end timestamptz NOT NULL DEFAULT now(),
    cancel_at_period_end boolean NOT NULL DEFAULT false,
    updated_at timestamptz DEFAULT now(),
    CONSTRAINT unique_user_subscription UNIQUE (user_id)
  );
  CREATE TABLE feed_events (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    event_type varchar(50) NOT NULL,
    metadata_payload jsonb DEFAULT '{}',
    created_at timestamptz DEFAULT now()
  );
  CREATE TABLE feed_comments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id uuid NOT NULL REFERENCES feed_events(id) ON DELETE CASCADE,
    author_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    deleted_by uuid REFERENCES users(id) ON DELETE SET NULL,
    body text NOT NULL
  );
  CREATE TABLE agent_publications (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    principal_id text NOT NULL,
    operation text NOT NULL,
    delivery_key text NOT NULL,
    actor_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status text NOT NULL CHECK (status IN ('in_flight', 'completed', 'failed')),
    feed_event_id uuid REFERENCES feed_events(id) ON DELETE SET NULL,
    receipt_payload jsonb NOT NULL DEFAULT '{}',
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT uniq_agent_publication_key UNIQUE (principal_id, operation, delivery_key)
  );
  CREATE TABLE token_balances (
    user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    spirit numeric(18,4) NOT NULL DEFAULT 0
  );
  CREATE TABLE sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "userId" uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE
  );
`;

const TABLES = [
  "users",
  "user_profiles",
  "user_subscriptions",
  "feed_events",
  "feed_comments",
  "agent_publications",
  "token_balances",
  "sessions",
];

function requireDisposableUrl(raw: string | undefined): string {
  const url = new URL(raw ?? "");
  if (
    !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) ||
    url.search !== "" ||
    !/^\/moon_merge_test[a-z0-9_]*$/.test(url.pathname)
  ) {
    throw new Error("The merge proof requires a disposable loopback moon_merge_test database");
  }
  return url.toString();
}

interface Seeded {
  dupAries: string;
  twinAries: string;
  dupCancer: string;
  twinCancer: string;
  ariesEvents: string[];
  cancerEvent: string;
  ariesPublication: string;
  cancerPublication: string;
  ariesSubscription: string;
  cancerSubscription: string;
  twinCancerSubscription: string;
}

suite("scripts/mergeMoonAgents.ts against a disposable PostgreSQL", () => {
  jest.setTimeout(60_000);
  let url: string;
  let db: Client;
  let seeded: Seeded;

  async function insertedId(sql: string, values: unknown[]): Promise<string> {
    const { rows } = await db.query<{ id: string }>(`${sql} RETURNING id`, values);
    const [row] = rows;
    if (!row) throw new Error(`no row inserted by ${sql}`);
    return row.id;
  }

  async function user(slug: string, name: string, isAgent = true): Promise<string> {
    const email = isAgent ? `${slug}@agentic.alchm.kitchen` : `${slug}@example.test`;
    const id = await insertedId("INSERT INTO users (email, is_agent, profile) VALUES ($1, $2, $3)", [
      email,
      isAgent,
      JSON.stringify({ email, isAgent }),
    ]);
    await db.query(
      `INSERT INTO user_profiles (user_id, name, monica_single, monica_constant, monica_method)
       VALUES ($1, $2, 0.5, 0.5, 'single-body')`,
      [id, name],
    );
    return id;
  }

  const event = (actor: string, key: string) =>
    insertedId(
      `INSERT INTO feed_events (actor_id, event_type, metadata_payload)
       VALUES ($1, 'recipe_generation', $2)`,
      [actor, JSON.stringify({ idempotencyKey: key })],
    );

  const publication = (actor: string, feedEvent: string, key: string) =>
    insertedId(
      `INSERT INTO agent_publications
         (principal_id, operation, delivery_key, actor_id, status, feed_event_id, receipt_payload)
       VALUES ('internal_api_secret', 'feed_publish', $1, $2, 'completed', $3, '{"agentEmail": "kept"}')`,
      [key, actor, feedEvent],
    );

  const subscription = (userId: string) =>
    insertedId(
      `INSERT INTO user_subscriptions (user_id, tier, current_period_end)
       VALUES ($1, 'premium', '2026-06-30T00:00:00Z')`,
      [userId],
    );

  /** Two mergeable pairs, one account another table points at, one without a twin, two bystanders. */
  async function seed(): Promise<Seeded> {
    const dupAries = await user("moon-agent-5", "Moon Agent 5");
    const twinAries = await user("planetary-moon-aries-5", "Full Moon in Aries 5 Degree");
    const dupCancer = await user("moon-agent-95", "Moon Agent 95");
    const twinCancer = await user("planetary-moon-cancer-5", "Last Quarter Moon in Cancer 5 Degree");
    const dupLibra = await user("moon-agent-200", "Moon Agent 200");
    await user("planetary-moon-libra-20", "New Moon in Libra 20 Degree");
    const dupOrphan = await user("moon-agent-359", "Moon Agent 359");
    const phase = await user("moon-phase-full-5", "Moon Phase Full 5");
    const human = await user("person", "A Person", false);

    const ariesEvents = [await event(dupAries, "a1"), await event(dupAries, "a2")];
    const cancerEvent = await event(dupCancer, "c1");
    await event(twinAries, "t1");
    await event(dupLibra, "l1");
    await event(phase, "p1");
    const [firstEvent] = ariesEvents;
    if (!firstEvent) throw new Error("seed event missing");
    await db.query("INSERT INTO feed_comments (event_id, author_id, body) VALUES ($1, $2, 'nice')", [
      firstEvent,
      human,
    ]);

    const ariesPublication = await publication(dupAries, firstEvent, "key-a1");
    const cancerPublication = await publication(dupCancer, cancerEvent, "key-c1");
    const ariesSubscription = await subscription(dupAries);
    const cancerSubscription = await subscription(dupCancer);
    const twinCancerSubscription = await subscription(twinCancer);
    await subscription(human);
    await db.query("UPDATE user_profiles SET natal_positions = 'null' WHERE user_id = $1", [dupAries]);
    await db.query("UPDATE user_profiles SET natal_positions = NULL WHERE user_id = $1", [dupCancer]);
    await db.query("UPDATE users SET profile = 'null' WHERE id = $1", [dupCancer]);
    await db.query("INSERT INTO token_balances (user_id) VALUES ($1)", [dupLibra]);
    await db.query('INSERT INTO sessions ("userId") VALUES ($1)', [dupOrphan]);

    return {
      dupAries, twinAries, dupCancer, twinCancer, ariesEvents, cancerEvent,
      ariesPublication, cancerPublication, ariesSubscription, cancerSubscription,
      twinCancerSubscription,
    };
  }

  /** Every row of every table, in a stable order. */
  async function dump(): Promise<Record<string, unknown[]>> {
    const state: Record<string, unknown[]> = {};
    for (const table of TABLES) {
      const { rows } = await db.query<{ row: string }>(
        `SELECT t::text AS row FROM ${table} t ORDER BY t::text`,
      );
      state[table] = rows.map((r) => r.row);
    }
    return state;
  }

  async function snapshotTables(): Promise<string[]> {
    const { rows } = await db.query<{ tablename: string }>(
      "SELECT tablename FROM pg_tables WHERE tablename LIKE 'moon_agent_merge_%'",
    );
    return rows.map((r) => r.tablename);
  }

  async function column(sql: string, values: unknown[] = []): Promise<unknown[]> {
    const { rows } = await db.query<{ value: unknown }>(sql, values);
    return rows.map((r) => r.value);
  }

  function run(args: string[], env: Record<string, string> = {}) {
    const result = spawnSync("bun", ["scripts/mergeMoonAgents.ts", ...args], {
      cwd: process.cwd(),
      env: { ...process.env, DATABASE_PUBLIC_URL: url, ...env },
      encoding: "utf8",
      timeout: 45_000,
    });
    return { status: result.status, output: `${result.stdout}${result.stderr}` };
  }

  function fingerprintIn(output: string, kind: "Plan" | "Undo"): string {
    const found = new RegExp(`${kind} fingerprint: ([0-9a-f]{16})`).exec(output)?.[1];
    if (!found) throw new Error(`no ${kind} fingerprint in:\n${output}`);
    return found;
  }

  /** The same command, without blocking, for a test that acts while it runs. */
  function start(args: string[]): Promise<{ status: number | null; output: string }> {
    return new Promise((resolve, reject) => {
      const child = spawn("bun", ["scripts/mergeMoonAgents.ts", ...args], {
        cwd: process.cwd(),
        env: { ...process.env, DATABASE_PUBLIC_URL: url },
        timeout: 45_000,
      });
      let output = "";
      const collect = (chunk: Buffer) => {
        output += chunk.toString("utf8");
      };
      child.stdout.on("data", collect);
      child.stderr.on("data", collect);
      child.on("error", reject);
      child.on("close", (status) => resolve({ status, output }));
    });
  }

  async function waitForABlockedSession(): Promise<void> {
    for (let attempt = 0; attempt < 400; attempt++) {
      const [blocked] = await column(
        `SELECT count(*)::int AS value FROM pg_stat_activity
          WHERE datname = current_database() AND wait_event_type = 'Lock'`,
      );
      if (blocked !== 0) return;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    throw new Error("nothing waited for a lock");
  }

  /**
   * Run the command while another session holds an uncommitted write: it has to
   * wait for that write, then judge what was committed.
   */
  async function during(args: string[], write: (writer: Client) => Promise<unknown>) {
    const writer = new Client({ connectionString: url });
    await writer.connect();
    let pending: ReturnType<typeof start>;
    try {
      await writer.query("BEGIN");
      await write(writer);
      pending = start(args);
      await waitForABlockedSession();
      await writer.query("COMMIT");
    } finally {
      await writer.end();
    }
    return pending;
  }

  const applyDuring = (write: (writer: Client) => Promise<unknown>) =>
    during([`--apply=${fingerprintIn(run([]).output, "Plan")}`], write);

  const moonAgentsLeft = () =>
    column("SELECT count(*)::int AS value FROM users WHERE email LIKE 'moon-agent-%'");

  /** Another Moon Agent and its twin at an unused Aries degree. */
  async function pair(degree: number): Promise<{ dup: string; twin: string }> {
    return {
      dup: await user(`moon-agent-${degree}`, `Moon Agent ${degree}`),
      twin: await user(`planetary-moon-aries-${degree}`, `Full Moon in Aries ${degree} Degree`),
    };
  }

  /** Dry run, then apply that exact plan. Returns the undo table's name. */
  function merge(merged = 2): string {
    const applied = run([`--apply=${fingerprintIn(run([]).output, "Plan")}`]);
    expect(applied.output).toContain(`${merged} accounts merged`);
    expect(applied.status).toBe(0);
    const table = /moon_agent_merge_\d{8}_\d{6}/.exec(applied.output)?.[0];
    if (!table) throw new Error(`no undo table in:\n${applied.output}`);
    return table;
  }

  beforeAll(async () => {
    url = requireDisposableUrl(databaseUrl);
    db = new Client({ connectionString: url });
    await db.connect();
  });

  beforeEach(async () => {
    await db.query(SCHEMA);
    seeded = await seed();
  });

  afterAll(async () => {
    await db?.end();
  });

  it("reports the plan in a dry run and writes nothing, even in a read-only session", async () => {
    const before = await dump();

    const result = run([], { PGOPTIONS: "-c default_transaction_read_only=on" });

    expect(result.output).toContain("dry run");
    expect(result.output).toMatch(/script version: [0-9a-f]{16}/);
    expect(result.output).toMatch(/accounts found\s+4\b/);
    expect(result.output).toMatch(/to merge\s+2\b/);
    expect(result.output).toMatch(/skipped\s+2\b/);
    expect(result.output).toMatch(/feed events to move\s+3\b/);
    expect(result.output).toMatch(/publications to move\s+2\b/);
    expect(result.output).toMatch(/subscriptions to move\s+1\b/);
    expect(result.output).toMatch(/subscriptions to remove\s+1\b/);
    expect(result.output).toMatch(/referenced by token_balances\.user_id\s+1\b/);
    expect(result.output).toMatch(/referenced by sessions\.userId\s+1\b/);
    expect(result.output).toMatch(/no planetary twin\s+1\b/);
    expect(result.output).toContain("moon-agent-200: referenced by token_balances.user_id");
    expect(result.output).toContain("moon-agent-359: no planetary twin; referenced by sessions.userId");
    expect(fingerprintIn(result.output, "Plan")).toHaveLength(16);
    expect(result.status).toBe(0);
    expect(await dump()).toEqual(before);
    expect(await snapshotTables()).toEqual([]);
  });

  it("refuses to apply anything but the plan that was reviewed", async () => {
    const reviewed = fingerprintIn(run([]).output, "Plan");
    await event(seeded.dupAries, "arrived-later");
    const before = await dump();

    const result = run([`--apply=${reviewed}`]);

    expect(result.output).toContain("changed since that dry run");
    expect(result.output).not.toContain(fingerprintIn(run([]).output, "Plan"));
    expect(result.output).toContain("Nothing was changed");
    expect(result.status).toBe(1);
    expect(await dump()).toEqual(before);
    expect(await snapshotTables()).toEqual([]);
  });

  it.each([
    [["--apply"]],
    [["--apply=yes"]],
    [["--aply=0123456789abcdef"]],
    [["--restore=users"]],
    [["--write"]],
  ])("refuses the arguments %p", async (args) => {
    const before = await dump();

    const result = run(args);

    expect(result.output).toContain("Usage:");
    expect(result.status).toBe(1);
    expect(await dump()).toEqual(before);
  });

  it("moves the history to the twin and removes the duplicate", async () => {
    const before = await dump();

    const table = merge();

    expect(await column("SELECT email AS value FROM users WHERE email LIKE 'moon-agent-%' ORDER BY 1")).toEqual([
      "moon-agent-200@agentic.alchm.kitchen",
      "moon-agent-359@agentic.alchm.kitchen",
    ]);
    expect(
      await column("SELECT actor_id AS value FROM feed_events WHERE id = ANY($1)", [seeded.ariesEvents]),
    ).toEqual([seeded.twinAries, seeded.twinAries]);
    expect(await column("SELECT actor_id AS value FROM feed_events WHERE id = $1", [seeded.cancerEvent])).toEqual([
      seeded.twinCancer,
    ]);
    expect(
      (
        await column(
          "SELECT actor_id || ' ' || feed_event_id AS value FROM agent_publications WHERE id = ANY($1)",
          [[seeded.ariesPublication, seeded.cancerPublication]],
        )
      ).sort(),
    ).toEqual(
      [
        `${seeded.twinAries} ${seeded.ariesEvents[0]}`,
        `${seeded.twinCancer} ${seeded.cancerEvent}`,
      ].sort(),
    );
    expect(await column("SELECT user_id AS value FROM user_subscriptions WHERE id = $1", [seeded.ariesSubscription])).toEqual([
      seeded.twinAries,
    ]);
    expect(await column("SELECT id AS value FROM user_subscriptions WHERE id = $1", [seeded.cancerSubscription])).toEqual([]);
    expect(
      await column("SELECT id AS value FROM user_subscriptions WHERE user_id = $1", [seeded.twinCancer]),
    ).toEqual([seeded.twinCancerSubscription]);
    expect(await column("SELECT count(*)::int AS value FROM feed_events")).toEqual([before.feed_events?.length]);
    expect(await column("SELECT count(*)::int AS value FROM feed_comments")).toEqual([1]);
    expect(await column("SELECT count(*)::int AS value FROM token_balances")).toEqual([1]);
    expect(await column("SELECT count(*)::int AS value FROM sessions")).toEqual([1]);
    expect(
      (
        await column(
          `SELECT table_name || ' ' || change || ' ' || count(*) AS value FROM ${table}
            GROUP BY table_name, change`,
        )
      ).sort(),
    ).toEqual([
      "agent_publications moved 2",
      "feed_events moved 3",
      "user_profiles removed 2",
      "user_subscriptions moved 1",
      "user_subscriptions removed 1",
      "users removed 2",
    ]);

    const again = run([]);
    expect(again.output).toMatch(/to merge\s+0\b/);
    expect(again.output).toMatch(/skipped\s+2\b/);
    expect(again.output).toContain("Nothing to merge");
    expect(again.status).toBe(0);
  });

  it("undoes a merge, returning every row to its earlier state", async () => {
    const before = await dump();
    const table = merge();
    const merged = await dump();

    const preview = run([`--restore=${table}`], { PGOPTIONS: "-c default_transaction_read_only=on" });

    expect(preview.output).toMatch(/accounts to restore\s+2\b/);
    expect(preview.output).toMatch(/feed events to move back\s+3\b/);
    expect(preview.output).toMatch(/left as they are\s+0\b/);
    expect(preview.status).toBe(0);
    expect(await dump()).toEqual(merged);

    const undone = run([`--restore=${table}`, `--apply=${fingerprintIn(preview.output, "Undo")}`]);

    expect(undone.output).toContain("Merge undone");
    expect(undone.status).toBe(0);
    expect(await dump()).toEqual(before);
  });

  it("leaves events that were pruned since the merge alone", async () => {
    const table = merge();
    await db.query("DELETE FROM feed_events WHERE id = $1", [seeded.ariesEvents[1]]);

    const preview = run([`--restore=${table}`]);
    expect(preview.output).toMatch(/feed events to move back\s+2\b/);
    expect(preview.output).toMatch(/left as they are\s+1\b/);
    const undone = run([`--restore=${table}`, `--apply=${fingerprintIn(preview.output, "Undo")}`]);

    expect(undone.status).toBe(0);
    expect(
      await column("SELECT actor_id AS value FROM feed_events WHERE id = $1", [seeded.ariesEvents[0]]),
    ).toEqual([seeded.dupAries]);
  });

  it("refuses to undo anything but the undo that was reviewed", async () => {
    const table = merge();
    const reviewed = fingerprintIn(run([`--restore=${table}`]).output, "Undo");
    await db.query("DELETE FROM feed_events WHERE id = $1", [seeded.cancerEvent]);
    const before = await dump();

    const result = run([`--restore=${table}`, `--apply=${reviewed}`]);

    expect(result.output).toContain("changed since that dry run");
    expect(result.status).toBe(1);
    expect(await dump()).toEqual(before);
  });

  it("refuses to undo a merge once an account it removed exists again", async () => {
    const table = merge();
    await user("moon-agent-5", "Moon Agent 5");
    const before = await dump();

    const result = run([`--restore=${table}`]);

    expect(result.output).toContain("exist again");
    expect(result.output).toContain("run the merge again");
    expect(result.output).toContain("removed by hand");
    expect(result.status).toBe(1);
    expect(await dump()).toEqual(before);
  });

  it("changes nothing when a step fails part way", async () => {
    await db.query(`
      CREATE FUNCTION refuse_delete() RETURNS trigger LANGUAGE plpgsql
        AS $$ BEGIN RAISE EXCEPTION 'refused for the test'; END $$;
      CREATE TRIGGER refuse_delete BEFORE DELETE ON users FOR EACH ROW
        WHEN (OLD.email = 'moon-agent-95@agentic.alchm.kitchen') EXECUTE FUNCTION refuse_delete();
    `);
    const reviewed = fingerprintIn(run([]).output, "Plan");
    const before = await dump();

    const result = run([`--apply=${reviewed}`]);

    expect(result.output).toContain("refused for the test");
    expect(result.output).toContain("Nothing was changed");
    expect(result.status).toBe(1);
    expect(await dump()).toEqual(before);
    expect(await snapshotTables()).toEqual([]);
  });

  it("gives up, changing nothing, while something else is writing to a duplicate", async () => {
    const reviewed = fingerprintIn(run([]).output, "Plan");
    const before = await dump();
    const writer = new Client({ connectionString: url });
    await writer.connect();
    try {
      await writer.query("BEGIN");
      await writer.query(
        "INSERT INTO feed_events (actor_id, event_type) VALUES ($1, 'recipe_generation')",
        [seeded.dupAries],
      );

      const result = run([`--apply=${reviewed}`]);

      expect(result.output).toContain("lock timeout");
      expect(result.output).toContain("Nothing was changed");
      expect(result.status).toBe(1);
    } finally {
      await writer.query("ROLLBACK");
      await writer.end();
    }
    expect(await dump()).toEqual(before);
    expect(await snapshotTables()).toEqual([]);
  });

  it("keeps a write that was still uncommitted when the merge began", async () => {
    const result = await applyDuring((writer) =>
      writer.query(
        `INSERT INTO feed_events (actor_id, event_type, metadata_payload)
         VALUES ($1, 'recipe_generation', '{"idempotencyKey": "late"}')`,
        [seeded.dupAries],
      ),
    );

    expect(result.output).toContain("changed since that dry run");
    expect(result.status).toBe(1);
    expect(
      await column(
        "SELECT actor_id AS value FROM feed_events WHERE metadata_payload->>'idempotencyKey' = 'late'",
      ),
    ).toEqual([seeded.dupAries]);
    expect(await snapshotTables()).toEqual([]);
  });

  it("skips every account the database shows as used or unsafe to move", async () => {
    const cases: Array<[number, string, (ids: { dup: string; twin: string }) => Promise<unknown>]> = [
      [10, "has signed in or holds a wallet", ({ dup }) => db.query("UPDATE users SET last_login_at = now() WHERE id = $1", [dup])],
      [11, "has signed in or holds a wallet", ({ dup }) => db.query("UPDATE users SET login_count = 1 WHERE id = $1", [dup])],
      [12, "has signed in or holds a wallet", ({ dup }) => db.query("UPDATE users SET privy_did = 'did:test:12' WHERE id = $1", [dup])],
      [13, "has signed in or holds a wallet", ({ dup }) => db.query("UPDATE users SET wallet_address = '0x13' WHERE id = $1", [dup])],
      [14, "not an ordinary agent account", ({ dup }) => db.query("UPDATE users SET role = 'ADMIN' WHERE id = $1", [dup])],
      [15, "not an ordinary agent account", ({ dup }) => db.query("UPDATE users SET is_agent = false WHERE id = $1", [dup])],
      [16, "twin is not an active agent account", ({ twin }) => db.query("UPDATE users SET is_active = false WHERE id = $1", [twin])],
      [
        17,
        "publication still in progress",
        ({ dup }) =>
          db.query(
            `INSERT INTO agent_publications (principal_id, operation, delivery_key, actor_id, status)
             VALUES ('internal_api_secret', 'feed_publish', 'busy', $1, 'in_flight')`,
            [dup],
          ),
      ],
      [
        18,
        "subscription is linked to Stripe",
        ({ dup }) => db.query("INSERT INTO user_subscriptions (user_id, stripe_customer_id) VALUES ($1, 'cus_test')", [dup]),
      ],
      [
        19,
        "subscription is linked to Stripe",
        ({ dup }) => db.query("INSERT INTO user_subscriptions (user_id, stripe_subscription_id) VALUES ($1, 'sub_test')", [dup]),
      ],
    ];
    for (const [degree, , spoil] of cases) await spoil(await pair(degree));

    const { output } = run([]);

    expect(output).toMatch(/to merge\s+2\b/);
    expect(output).toMatch(/skipped\s+12\b/);
    expect(output).toMatch(/has signed in or holds a wallet\s+4\b/);
    expect(output).toMatch(/not an ordinary agent account\s+2\b/);
    expect(output).toMatch(/twin is not an active agent account\s+1\b/);
    expect(output).toMatch(/publication still in progress\s+1\b/);
    expect(output).toMatch(/subscription is linked to Stripe\s+2\b/);
    merge();
    expect(await column("SELECT count(*)::int AS value FROM users WHERE email ~ '^moon-agent-1[0-9]@'")).toEqual([
      cases.length,
    ]);
  });

  it("counts a kept subscription that ends sooner or is about to cancel", async () => {
    for (const [degree, end, cancels] of [
      [20, "2026-05-31T00:00:00Z", false],
      [21, "2026-06-30T00:00:00Z", true],
    ] as const) {
      const { dup, twin } = await pair(degree);
      await subscription(dup);
      await db.query(
        `INSERT INTO user_subscriptions (user_id, tier, current_period_end, cancel_at_period_end)
         VALUES ($1, 'premium', $2, $3)`,
        [twin, end, cancels],
      );
    }

    const { output } = run([]);

    expect(output).toMatch(/subscriptions to remove\s+3\b/);
    expect(output).toMatch(/kept one differs or ends sooner\s+2\b/);
    expect(output).toContain("kept subscription differs or ends sooner: moon-agent-20, moon-agent-21");
  });

  it("records a profile as it was committed, even if it changed as the merge began", async () => {
    const result = await applyDuring((writer) =>
      writer.query(`UPDATE user_profiles SET natal_positions = '["late"]' WHERE user_id = $1`, [seeded.dupAries]),
    );
    expect(result.status).toBe(0);
    const table = /moon_agent_merge_\d{8}_\d{6}/.exec(result.output)?.[0] ?? "";

    const preview = run([`--restore=${table}`]);
    expect(run([`--restore=${table}`, `--apply=${fingerprintIn(preview.output, "Undo")}`]).status).toBe(0);

    expect(
      await column("SELECT natal_positions::text AS value FROM user_profiles WHERE user_id = $1", [seeded.dupAries]),
    ).toEqual(['["late"]']);
  });

  it.each<[string, RegExp, (writer: Client, ids: Seeded) => Promise<unknown>]>([
    [
      "a duplicate's subscription is linked to Stripe",
      /subscription is linked to Stripe/,
      (writer, ids) =>
        writer.query("UPDATE user_subscriptions SET stripe_subscription_id = 'sub_late' WHERE id = $1", [
          ids.ariesSubscription,
        ]),
    ],
    [
      "a publication is retried",
      /publication still in progress/,
      (writer, ids) =>
        writer.query("UPDATE agent_publications SET status = 'in_flight' WHERE id = $1", [ids.ariesPublication]),
    ],
    [
      "a twin loses its subscription",
      /subscriptions to move\s+2\b/,
      (writer, ids) => writer.query("DELETE FROM user_subscriptions WHERE id = $1", [ids.twinCancerSubscription]),
    ],
    [
      "a duplicate is renamed",
      /names give a different placement/,
      (writer, ids) =>
        writer.query("UPDATE user_profiles SET name = 'Moon Agent 6' WHERE user_id = $1", [ids.dupAries]),
    ],
    [
      "a twin is deactivated",
      /twin is not an active agent account/,
      (writer, ids) => writer.query("UPDATE users SET is_active = false WHERE id = $1", [ids.twinAries]),
    ],
    [
      "a twin is renamed",
      /names give a different placement/,
      (writer, ids) =>
        writer.query("UPDATE user_profiles SET name = 'Moon in Taurus 5 Degree' WHERE user_id = $1", [
          ids.twinAries,
        ]),
    ],
  ])("merges nothing if, as it begins, %s", async (_label, shown, write) => {
    const result = await applyDuring((writer) => write(writer, seeded));

    expect(result.output).toMatch(shown);
    expect(result.output).toContain("changed since that dry run");
    expect(result.status).toBe(1);
    expect(await moonAgentsLeft()).toEqual([4]);
    expect(await snapshotTables()).toEqual([]);
  });

  it("stops if an event it planned to move is moved elsewhere as it begins", async () => {
    const [bystander] = await column("SELECT id AS value FROM users WHERE email LIKE 'moon-phase-%'");

    const result = await applyDuring((writer) =>
      writer.query("UPDATE feed_events SET actor_id = $2 WHERE id = $1", [seeded.cancerEvent, bystander]),
    );

    expect(result.output).toContain("feed_events to move: expected 3 rows, found 2");
    expect(result.status).toBe(1);
    expect(await moonAgentsLeft()).toEqual([4]);
    expect(await snapshotTables()).toEqual([]);
  });

  it("refuses to apply once a subscription it would move has changed", async () => {
    const reviewed = fingerprintIn(run([]).output, "Plan");
    await db.query("UPDATE user_subscriptions SET current_period_end = now() WHERE id = $1", [
      seeded.ariesSubscription,
    ]);

    const result = run([`--apply=${reviewed}`]);

    expect(result.output).toContain("changed since that dry run");
    expect(result.status).toBe(1);
    expect(await snapshotTables()).toEqual([]);
  });

  it("reads dates the same whatever style the connection uses", async () => {
    await db.query("UPDATE user_subscriptions SET current_period_end = '2026-05-01T00:00:00Z' WHERE id = $1", [
      seeded.twinCancerSubscription,
    ]);
    const german = { PGOPTIONS: "-c datestyle=German,DMY" };

    const preview = run([], german);
    expect(preview.output).toMatch(/kept one differs or ends sooner\s+1\b/);
    const applied = run([`--apply=${fingerprintIn(preview.output, "Plan")}`], german);

    expect(applied.output).toContain("2 accounts merged");
    expect(applied.status).toBe(0);
  });

  it.each<[string, string, (writer: Client, ids: Seeded, bystander: unknown) => Promise<unknown>]>([
    [
      "a moved subscription changes",
      "user_subscriptions to move back: expected 1 rows, found 0",
      (writer, ids) =>
        writer.query("UPDATE user_subscriptions SET tier = 'pa_agent' WHERE id = $1", [ids.ariesSubscription]),
    ],
    [
      "a moved event is moved again",
      "feed_events to move back: expected 3 rows, found 2",
      (writer, ids, bystander) =>
        writer.query("UPDATE feed_events SET actor_id = $2 WHERE id = $1", [ids.cancerEvent, bystander]),
    ],
  ])("undoes nothing if, as the undo begins, %s", async (_label, message, write) => {
    const table = merge();
    const [bystander] = await column("SELECT id AS value FROM users WHERE email LIKE 'moon-phase-%'");
    const reviewed = fingerprintIn(run([`--restore=${table}`]).output, "Undo");

    const result = await during([`--restore=${table}`, `--apply=${reviewed}`], (writer) =>
      write(writer, seeded, bystander),
    );

    expect(result.output).toContain(message);
    expect(result.status).toBe(1);
    expect(await moonAgentsLeft()).toEqual([2]);
    // The undo table was not used up: it can be reviewed again.
    expect(run([`--restore=${table}`]).output).toMatch(/left as they are\s+1\b/);
  });

  it("says how to check on an undo whose commit failed", async () => {
    const table = merge();
    await db.query(`
      CREATE FUNCTION fail_late() RETURNS trigger LANGUAGE plpgsql
        AS $$ BEGIN RAISE EXCEPTION 'refused at commit'; END $$;
      CREATE CONSTRAINT TRIGGER fail_late AFTER INSERT ON users DEFERRABLE INITIALLY DEFERRED
        FOR EACH ROW EXECUTE FUNCTION fail_late();
    `);
    const reviewed = fingerprintIn(run([`--restore=${table}`]).output, "Undo");
    const before = await dump();

    const result = run([`--restore=${table}`, `--apply=${reviewed}`]);

    expect(result.output).toContain("refused at commit");
    expect(result.output).toContain(`--restore=${table} without --apply`);
    expect(result.output).toContain("already been used");
    expect(result.output).not.toContain("undo table named above exists");
    expect(result.status).toBe(1);
    expect(await dump()).toEqual(before);
  });

  it("refuses to undo once the table a moved subscription is in has changed shape", async () => {
    await db.query("DELETE FROM user_subscriptions WHERE id = $1", [seeded.twinCancerSubscription]);
    const table = merge();
    await db.query("ALTER TABLE user_subscriptions ADD COLUMN note text");

    const result = run([`--restore=${table}`]);

    expect(result.output).toContain("changed shape since the merge: user_subscriptions");
    expect(result.status).toBe(1);
  });

  it("stops if a row it planned to move does not move", async () => {
    await db.query(`
      CREATE FUNCTION hold_row() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RETURN NULL; END $$;
      CREATE TRIGGER hold_row BEFORE UPDATE ON feed_events FOR EACH ROW
        WHEN (OLD.metadata_payload->>'idempotencyKey' = 'c1') EXECUTE FUNCTION hold_row();
    `);
    const reviewed = fingerprintIn(run([]).output, "Plan");
    const before = await dump();

    const result = run([`--apply=${reviewed}`]);

    expect(result.output).toContain("feed_events to move: expected 3 rows, found 2");
    expect(result.status).toBe(1);
    expect(await dump()).toEqual(before);
  });

  it("names the undo table when the commit itself fails", async () => {
    await db.query(`
      CREATE FUNCTION fail_late() RETURNS trigger LANGUAGE plpgsql
        AS $$ BEGIN RAISE EXCEPTION 'refused at commit'; END $$;
      CREATE CONSTRAINT TRIGGER fail_late AFTER DELETE ON users DEFERRABLE INITIALLY DEFERRED
        FOR EACH ROW EXECUTE FUNCTION fail_late();
    `);
    const reviewed = fingerprintIn(run([]).output, "Plan");
    const before = await dump();

    const result = run([`--apply=${reviewed}`]);

    expect(result.output).toContain("refused at commit");
    expect(result.output).toContain("not confirmed");
    expect(result.output).toMatch(/undo table: moon_agent_merge_\d{8}_\d{6}/);
    expect(result.status).toBe(1);
    expect(await dump()).toEqual(before);
  });

  it("leaves rows that were moved again or changed since the merge", async () => {
    const table = merge();
    const [bystander] = await column("SELECT id AS value FROM users WHERE email LIKE 'moon-phase-%'");
    await db.query("UPDATE feed_events SET actor_id = $2 WHERE id = $1", [seeded.cancerEvent, bystander]);
    await db.query("UPDATE agent_publications SET actor_id = $2 WHERE id = $1", [seeded.cancerPublication, bystander]);
    await db.query("UPDATE user_subscriptions SET tier = 'pa_agent' WHERE id = $1", [seeded.ariesSubscription]);

    const preview = run([`--restore=${table}`]);
    expect(preview.output).toMatch(/subscriptions to move back\s+0\b/);
    expect(preview.output).toMatch(/feed events to move back\s+2\b/);
    expect(preview.output).toMatch(/publications to move back\s+1\b/);
    expect(preview.output).toMatch(/left as they are\s+3\b/);
    expect(preview.output).toContain(`user_subscriptions ${seeded.ariesSubscription}`);
    expect(run([`--restore=${table}`, `--apply=${fingerprintIn(preview.output, "Undo")}`]).status).toBe(0);

    expect(
      await column("SELECT user_id AS value FROM user_subscriptions WHERE id = $1", [seeded.ariesSubscription]),
    ).toEqual([seeded.twinAries]);
    expect(await column("SELECT actor_id AS value FROM feed_events WHERE id = $1", [seeded.cancerEvent])).toEqual([
      bystander,
    ]);
    expect(
      await column("SELECT actor_id AS value FROM agent_publications WHERE id = $1", [seeded.cancerPublication]),
    ).toEqual([bystander]);
  });

  it("refuses to undo once a restored table has changed shape", async () => {
    const table = merge();
    await db.query("ALTER TABLE user_profiles ADD COLUMN note text NOT NULL DEFAULT 'x'");
    const before = await dump();

    const result = run([`--restore=${table}`]);

    expect(result.output).toContain("changed shape since the merge: user_profiles");
    expect(result.status).toBe(1);
    expect(await dump()).toEqual(before);
  });

  it("refuses to use an undo table a second time", async () => {
    const first = merge();
    const preview = run([`--restore=${first}`]);
    expect(run([`--restore=${first}`, `--apply=${fingerprintIn(preview.output, "Undo")}`]).status).toBe(0);
    // Undo table names are stamped to the second.
    await new Promise((resolve) => setTimeout(resolve, 1100));
    merge();
    const before = await dump();

    const result = run([`--restore=${first}`]);

    expect(result.output).toContain("already been used");
    expect(result.status).toBe(1);
    expect(await dump()).toEqual(before);
  });

  it("stops if a new row points at a duplicate during the merge", async () => {
    // Stands in for any side effect that adds a reference after the accounts were
    // checked: removing the account would silently delete that row with it.
    await db.query(`
      CREATE FUNCTION add_session() RETURNS trigger LANGUAGE plpgsql
        AS $$ BEGIN INSERT INTO sessions ("userId") VALUES (OLD.actor_id); RETURN NEW; END $$;
      CREATE TRIGGER add_session AFTER UPDATE OF actor_id ON feed_events FOR EACH ROW
        EXECUTE FUNCTION add_session();
    `);
    const reviewed = fingerprintIn(run([]).output, "Plan");
    const before = await dump();

    const result = run([`--apply=${reviewed}`]);

    expect(result.output).toContain("rows still point at accounts about to be removed: sessions.userId");
    expect(result.status).toBe(1);
    expect(await dump()).toEqual(before);
    expect(await snapshotTables()).toEqual([]);
  });
});
