/**
 * User Database Service
 * Manages user profiles with birth data, natal charts, and preferences
 * Uses PostgreSQL for persistent storage with in-memory fallback
 */

import { randomUUID } from "crypto";
import type { UserProfile } from "@/contexts/UserContext";
import {
  AGENTIC_EMAIL_DOMAIN,
  canonicalizeAgentEmail,
} from "@/lib/agents/canonicalizeAgentEmail";
import {
  RetiredAgentAddressError,
  assertNotCreatingRetiredAgent,
  isRetiredAgentEmail,
} from "@/lib/agents/retiredAgentAddresses";
import type { User, UserRole } from "@/lib/auth/jwt-auth";
import { _logger } from "@/lib/logger";
import {
  creditTokensSql,
  signupGrantIdempotencyKey,
  SIGNUP_GRANT_PER_TOKEN,
  TOKEN_TYPES,
} from "@/services/tokenEconomyQueries";
import {
  AgentChartRequiredError,
  agentIsClassifiable,
} from "@/utils/agentChartInvariant";
import { agentMonicaWithMethod } from "@/utils/agentMonicaResolver";
import { enrichBirthDataWithInstant } from "@/utils/astrology/birthTimezone";
import { natalPositionsFromStoredChart } from "@/utils/fullChartMonica";
import { safeJsonParse } from "@/utils/typeGuards";

// Extended User type with profile data
export interface UserWithProfile extends User {
  profile: UserProfile;
  isAgent?: boolean;
}

/**
 * Thrown when a user identity lookup fails due to PostgreSQL unavailability
 * or timeout, so auth verification returns 503 instead of a false 401.
 */
export class UserDatabaseUnavailableError extends Error {
  constructor(message = "Database lookup failed", options?: ErrorOptions) {
    super(message, options);
    this.name = "UserDatabaseUnavailableError";
  }
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Check if we should use database (only in server-side contexts with DB available)
const isServerWithDB = (): boolean => typeof window === "undefined" && !!process.env.DATABASE_URL;

// Lazy-load database module to avoid build-time issues
let dbModule: typeof import("@/lib/database") | null = null;
const getDbModule = async (): Promise<typeof import("@/lib/database") | null> => {
  if (!dbModule && isServerWithDB()) {
    try {
      dbModule = await import("@/lib/database");
    } catch (_error) {
      _logger.warn("Database module not available, using in-memory storage");
    }
  }
  return dbModule;
};

interface UserWithProfileRow {
  id: string;
  email: string;
  password_hash: string;
  role?: string | null;
  is_active: boolean;
  is_agent?: boolean | null;
  privy_did?: string | null;
  wallet_address?: string | null;
  created_at: Date | string;
  last_login_at?: Date | string | null;
  profile_name?: string | null;
  name?: string | null;
  birth_data?: string | UserProfile["birthData"] | null;
  natal_chart?: string | UserProfile["natalChart"] | null;
  // users.profile JSONB (selected via `SELECT u.*`). Legacy fallback source for
  // rows onboarded via /api/agent-forge/ignite before the dual-write fix, which
  // wrote the natal chart / birth data here only, never to the columns above.
  profile?: string | Record<string, unknown> | null;
  dietary_preferences?: string | Record<string, unknown> | null;
  preferences?: string | Record<string, unknown> | null;
  group_members?: string | UserProfile["groupMembers"] | null;
  dining_groups?: string | UserProfile["diningGroups"] | null;
  onboarding_completed?: boolean | null;
}

const parseJsonColumn = <T>(value: string | T | null | undefined, fallback: T): T => {
  if (typeof value === "string") return safeJsonParse<T>(value, fallback) ?? fallback;
  return value ?? fallback;
};

/**
 * The write-side counterpart of `parseJsonColumn`: serialise a JSONB value, or
 * return SQL NULL when there is nothing to store.
 *
 * ⚠️ Use this instead of `JSON.stringify(x || {})`. That idiom writes the literal
 * `'{}'`, which is NON-NULL, so the column says "a chart is present" while holding
 * nothing. Measured in production: `natal_chart` is non-null but empty in 4940 of
 * 5015 rows, and `birth_data` in 1421 of 1425.
 *
 * Every reader was audited before this change and NONE is fooled — they either
 * guard on `.planets` or come through the `Object.keys(x).length > 0 ? x : undefined`
 * normalisation further down this file. So this is not a bug fix; it is making the
 * stored value mean what it says, which is the standard the rest of this codebase
 * is held to. Readers behave identically on NULL: `parseJsonColumn` and the route
 * handlers' `parseJsonField` both test `!value`, which is true for null and for
 * `undefined` alike.
 *
 * An empty object is treated as absent deliberately. `{}` is the shape the old
 * idiom produced, and a caller passing it means "I have no chart", not "I have an
 * empty one".
 */
export const jsonbOrNull = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  if (Array.isArray(value)) return value.length > 0 ? JSON.stringify(value) : null;
  if (typeof value === "object") {
    // No `as object` needed — `typeof value === "object"` narrows unknown to
    // `object | null`, and null was already returned above.
    return Object.keys(value).length > 0 ? JSON.stringify(value) : null;
  }
  return JSON.stringify(value);
};

function nonEmptyObject<T extends object>(obj: T | undefined | null): T | undefined {
  return obj && Object.keys(obj).length > 0 ? obj : undefined;
}

class UserDatabaseService {
  // In-memory fallback storage
  private readonly users: Map<string, UserWithProfile> = new Map();
  private readonly emailIndex: Map<string, string> = new Map(); // email -> userId
  private initialized = false;

  constructor() {
    // Initialize is called lazily to avoid build-time issues
  }

  /**
   * Ensure the service is initialized
   */
  private ensureInitialized(): Promise<void> {
    if (this.initialized) return Promise.resolve();
    this.initialized = true;
    return Promise.resolve();
  }

  /**
   * Create a new user with profile
   */
  async createUser(data: {
    email: string;
    name: string;
    image?: string;
    passwordHash?: string;
    roles?: UserRole[];
    profile?: Partial<UserProfile>;
  }): Promise<UserWithProfile> {
    await this.ensureInitialized();
    const db = await getDbModule();

    const email = data.email.toLowerCase();

    // The email check is now handled atomically by the database constraint below.

    const userId = randomUUID();
    const now = new Date();

    const user: UserWithProfile = {
      id: userId,
      email,
      passwordHash: data.passwordHash ?? "TEMP_NO_PASSWORD",
      roles: data.roles ?? ["user" as UserRole],
      isActive: true,
      createdAt: now,
      profile: {
        userId,
        name: data.name,
        email,
        preferences: {},
        groupMembers: [],
        diningGroups: [],
        ...data.profile,
      },
    };

    if (!db && isRetiredAgentEmail(email) && !this.emailIndex.has(email)) {
      throw new RetiredAgentAddressError(email);
    }

    // Try PostgreSQL first
    if (db) {
      // Flag set inside the transaction when email already exists (race/cache-miss).
      // We resolve it AFTER the transaction to avoid a nested pool-connection inside
      // an open transaction (which could deadlock under pool exhaustion).
      let conflictOccurred = false;

      try {
        // Uses single 'role' ENUM column per migration 07
        const primaryRole = user.roles.includes("admin" as UserRole)
          ? "ADMIN"
          : "USER";
        await db.withTransaction(async (client) => {
          await assertNotCreatingRetiredAgent(client, email);
          // email_verified + login_count are NOT NULL in prod with no DEFAULT —
          // omitting them violates the not-null constraint and blocks signup.
          const insertUserResult = await client.query(
            `INSERT INTO users (id, email, name, image, password_hash, role, is_active, email_verified, login_count, profile, preferences, created_at)
             VALUES ($1, $2, $3, $4, $5, $6::user_role, $7, $8, $9, $10, $11, $12)
             ON CONFLICT (email) DO NOTHING RETURNING id`,
            [
              userId,
              email,
              data.name,
              data.image ?? null,
              user.passwordHash,
              primaryRole,
              true,
              true,
              0,
              JSON.stringify(user.profile),
              JSON.stringify(user.profile.preferences ?? {}),
              now,
            ],
          );

          if (!insertUserResult || insertUserResult.rowCount === 0) {
            // The email already exists (concurrent sign-in race or auth-cache miss).
            // Set the flag and return — withTransaction will COMMIT the no-op cleanly.
            conflictOccurred = true;
            return;
          }

          await client.query(
            `INSERT INTO user_profiles (user_id, name, dietary_preferences, birth_data, natal_chart, natal_positions, group_members, dining_groups, physics_model_version)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'esms-v2.0')
             ON CONFLICT (user_id) DO UPDATE SET
               name = EXCLUDED.name,
               dietary_preferences = EXCLUDED.dietary_preferences,
               -- Only fill natal_positions when it is currently absent. A
               -- COALESCE the other way round would let a re-run overwrite a
               -- richer stored chart with whatever this caller happened to hold.
               natal_positions = COALESCE(user_profiles.natal_positions, EXCLUDED.natal_positions),
               physics_model_version = 'esms-v2.0',
               updated_at = CURRENT_TIMESTAMP`,
            [
              userId,
              data.name,
              JSON.stringify(data.profile?.dietaryPreferences ?? {}),
              jsonbOrNull(data.profile?.birthData),
              jsonbOrNull(data.profile?.natalChart),
              // `[MEASURED 2026-08-12]` 0 of 8 chart-bearing humans held
              // natal_positions while 71 of 71 chart-bearing agents did, because
              // this writer persisted the chart and never the column that
              // `parseNatalPositions` actually reads — so every full-chart monica
              // for a human silently yielded nothing.
              //
              // Derived from the SAME chart written on the line above, through the
              // converter the reader's own rules live in, so the two columns
              // cannot disagree. Null when the chart is unusable: jsonbOrNull
              // keeps an empty array out of a NOT-NULL-looking column.
              jsonbOrNull(natalPositionsFromStoredChart(data.profile?.natalChart)),
              JSON.stringify(data.profile?.groupMembers ?? []),
              JSON.stringify(data.profile?.diningGroups ?? []),
            ],
          );

          // Seed token_balances and user_streaks per audit issue #9
          await client.query(
            `INSERT INTO token_balances (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
            [userId]
          );
          await client.query(
            `INSERT INTO user_streaks (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING`,
            [userId]
          );

          // ── Welcome grant, in the SAME transaction as the user row ────────
          //
          // `[MEASURED 2026-08-10]` 6 of 14 human signups held a zero balance
          // because the grant was not part of creating a user — it hung off ONE
          // of the three call sites that create one. `signIn` granted; the JIT
          // fallback in the `jwt` callback and the JIT heal in
          // `getDatabaseUserFromRequest` did not. Users who arrived by either
          // of those got the balance row seeded four lines above and nothing in
          // it, permanently: the "self-heals on the next sign-in" retry also
          // lives only in `signIn`, which had never completed for any of them.
          //
          // Seeding it here makes a user without a grant unconstructible rather
          // than merely unlikely, and it costs no round trip a caller can time
          // out on — two callers race `createUser` against an 8s timeout, so
          // this deliberately stays inside the open transaction instead of
          // awaiting the retry loop in `grantSignupBonus`.
          //
          // Reuses `creditTokensSql` rather than hand-writing the INSERTs: it
          // is the statement CI already PREPAREs against a real PostgreSQL, and
          // it upserts `token_balances` itself, so it is correct whether or not
          // the seed above won. Same idempotency key as `grantSignupBonus`, so
          // the two producers can never double-credit.
          const grantGroupId = randomUUID();
          for (const tokenType of TOKEN_TYPES) {
            const grant = creditTokensSql({
              userId,
              tokenType,
              amount: SIGNUP_GRANT_PER_TOKEN,
              sourceType: "signup_grant",
              sourceId: null,
              description:
                "Welcome to Alchm.kitchen — starter cosmic balance",
              transactionGroupId: grantGroupId,
              idempotencyKey: signupGrantIdempotencyKey(userId, tokenType),
            });
            await client.query(grant.sql, grant.values);
          }
        });

        if (!conflictOccurred) {
          _logger.info("User created in PostgreSQL:", {
            userId,
            email: data.email,
          });
        }
      } catch (error) {
        // A refusal keeps its type, so callers can answer 422 rather than 500.
        if (error instanceof RetiredAgentAddressError) throw error;
        _logger.error(
          "PostgreSQL user creation failed:",
          error,
        );
        throw new Error("Failed to create user in database", { cause: error });
      }

      // Resolve conflict outside the transaction to avoid nested pool connections.
      if (conflictOccurred) {
        const existing = await this.getUserByEmail(data.email);
        if (existing) {
          this.users.set(existing.id, existing);
          this.emailIndex.set(email, existing.id);
          _logger.info("createUser: conflict resolved — returned existing user:", { email });
          return existing;
        }
        throw new Error("createUser: conflict detected but existing user not found in DB");
      }
    }

    // Always update in-memory cache
    this.users.set(userId, user);
    this.emailIndex.set(email, userId);

    _logger.info("User created:", { userId, email });
    return user;
  }

  /**
   * Lightweight active-flag lookup for token validation. Avoids fetching large
   * profile JSONB columns and surfaces DB failures via `UserDatabaseUnavailableError`
   * instead of misreporting transient timeouts as inactive/deleted accounts.
   */
  async isUserActiveById(userId: string): Promise<boolean | null> {
    await this.ensureInitialized();
    const db = await getDbModule();

    if (db) {
      if (!UUID_RE.test(userId)) {
        return null;
      }
      try {
        const result = await db.executeQuery<{ is_active: boolean | null }>(
          `SELECT is_active FROM users WHERE id = $1::uuid`,
          [userId],
        );
        const [row] = result.rows;
        if (!row) return null;
        return row.is_active !== false;
      } catch (error) {
        _logger.error("PostgreSQL query failed in isUserActiveById:", error);
        throw new UserDatabaseUnavailableError("Database lookup failed", { cause: error });
      }
    }

    const user = this.users.get(userId);
    return user ? user.isActive : null;
  }

  /**
   * Get user by ID
   */
  async getUserById(userId: string): Promise<UserWithProfile | null> {
    await this.ensureInitialized();
    const db = await getDbModule();

    // Try PostgreSQL first
    if (db) {
      if (!UUID_RE.test(userId)) {
        return null;
      }
      try {
        const result = await db.executeQuery<UserWithProfileRow>(
          `SELECT u.*, up.name as profile_name, up.birth_data, up.natal_chart,
                  up.dietary_preferences, up.group_members, up.dining_groups, up.onboarding_completed
           FROM users u
           LEFT JOIN user_profiles up ON u.id = up.user_id
           WHERE u.id = $1::uuid`,
          [userId],
        );

        const [row] = result.rows;
        if (row) {
          return this.rowToUserWithProfile(row);
        }
        return null;
      } catch (error) {
        _logger.error("PostgreSQL query failed in getUserById:", error);
        throw new UserDatabaseUnavailableError("Database lookup failed", { cause: error });
      }
    }

    // Fallback to in-memory
    return this.users.get(userId) ?? null;
  }

  /**
   * Get user by email
   */
  async getUserByEmail(email: string): Promise<UserWithProfile | null> {
    await this.ensureInitialized();
    const db = await getDbModule();
    const normalizedEmail = canonicalizeAgentEmail(email);

    // Try PostgreSQL first
    if (db) {
      try {
        const result = await db.executeQuery<UserWithProfileRow>(
          `SELECT u.*, up.name as profile_name, up.birth_data, up.natal_chart,
                  up.dietary_preferences, up.group_members, up.dining_groups, up.onboarding_completed
           FROM users u
           LEFT JOIN user_profiles up ON u.id = up.user_id
           WHERE u.email = $1`,
          [normalizedEmail],
        );

        const [row] = result.rows;
        if (row) {
          return this.rowToUserWithProfile(row);
        }
        return null; // Return null explicitly if not found in DB
      } catch (error) {
        _logger.error("PostgreSQL query failed in getUserByEmail:", error);
        throw new Error("Database lookup failed", { cause: error });
      }
    }

    // Fallback to in-memory
    const userId = this.emailIndex.get(normalizedEmail);
    return userId ? this.users.get(userId) ?? null : null;
  }

  /**
   * Idempotent upsert of a PLANETARY agent identity — one whose whole chart is
   * its name.
   *
   * ── What this provisions, and what it does not ──────────────────────────────
   *
   * A planetary agent IS a placement: "Mercury Leo 7", "Moon Phase Waning
   * Gibbous 24". Its monica is classified from that name (`agentMonicaWithMethod`)
   * and it carries no birth chart — `natal_chart` and `natal_positions` keep
   * their column defaults of `'{}'` and `'[]'`.
   *
   * A HISTORICAL agent is the other kind: it has a real birth chart, which makes
   * it the same shape of user as a human. Those arrive through
   * `POST /api/internal/agent-sync` with a chart, and derive their positions
   * through `natalPositionsFromStoredChart` — the same converter `createUser`
   * uses for humans. They must NOT be provisioned here: this path has no way to
   * accept a chart, so routing one through it would silently drop it.
   *
   * `[MEASURED 2026-08-13]` against production, that split is real and visible:
   * of 6,311 agents holding a profile, 6,240 have no chart at all and 71 hold a
   * real chart with real positions. There is no third population.
   *
   * ── Relationship to the Python endpoint ────────────────────────────────────
   *
   * This used to claim it "mirrors" `backend/alchm_kitchen/main.py`'s
   * `POST /api/internal/agent-sync` so that both produce identical DB state.
   * They do not, and the difference is the whole point of this function: the
   * Python route writes a NAME-ONLY `user_profiles` row and leaves
   * `monica_method` NULL, while this classifies at creation inside the same
   * transaction. That is measurable — restricted to the agents the nightly
   * monica backfill has never touched (`updated_at = created_at`), 2 of 2 carry
   * a monica method they could only have received at creation.
   *
   * Throws when called with an email outside the agentic namespace — callers
   * must guard before invoking.
   */
  async ensurePlanetaryAgent(
    email: string,
    displayName?: string,
  ): Promise<UserWithProfile> {
    await this.ensureInitialized();
    const db = await getDbModule();

    const normalizedEmail = canonicalizeAgentEmail(email);
    if (!normalizedEmail.endsWith(AGENTIC_EMAIL_DOMAIN)) {
      throw new Error(
        `ensurePlanetaryAgent: refusing to auto-provision outside @agentic.alchm.kitchen namespace (got: ${normalizedEmail})`,
      );
    }

    const [localPart] = normalizedEmail.split("@");
    const fallbackSlug = (localPart ?? "").replace(/^planetary-/, "");
    const resolvedName =
      displayName?.trim() ||
      fallbackSlug
        .split("-")
        .filter(Boolean)
        .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
        .join(" ") ||
      "Agent";

    if (!db) {
      // No DATABASE_URL — fall through to in-memory cache (build/test path).
      const existingId = this.emailIndex.get(normalizedEmail);
      if (existingId) {
        const existing = this.users.get(existingId);
        if (existing) {
          existing.isAgent = true;
          existing.profile.name ??= resolvedName;
          return existing;
        }
      }
      if (isRetiredAgentEmail(normalizedEmail)) {
        throw new RetiredAgentAddressError(normalizedEmail);
      }
      // Same invariant as the DB path below. Without this, a developer with no
      // DATABASE_URL provisions a bare-name agent happily and the identical
      // call fails in production — a divergence that only shows up in CI.
      // Creation-only is sufficient here: the refresh branch above returns a
      // user that this guard already vetted, and in-memory rows never reach the
      // drift gate anyway. There is no chart on this path, so the predicate
      // reduces to the name.
      if (!agentIsClassifiable(resolvedName, undefined)) {
        throw new AgentChartRequiredError(normalizedEmail, resolvedName);
      }

      const userId = randomUUID();
      const now = new Date();
      const user: UserWithProfile = {
        id: userId,
        email: normalizedEmail,
        passwordHash: "AGENT_NO_LOGIN",
        roles: ["user" as UserRole],
        isActive: true,
        isAgent: true,
        createdAt: now,
        profile: {
          userId,
          name: resolvedName,
          email: normalizedEmail,
          preferences: {},
          groupMembers: [],
          diningGroups: [],
        },
      };
      this.users.set(userId, user);
      this.emailIndex.set(normalizedEmail, userId);
      return user;
    }

    const generatedId = randomUUID();
    try {
      await db.withTransaction(async (client) => {
        await assertNotCreatingRetiredAgent(client, normalizedEmail);
        // A stored name is never replaced: Monica is derived from it, and a row
        // holds one construction. `resolvedName` names only an agent without one,
        // and a blank name is not one.
        const insertUser = await client.query<{
          id: string;
          name: string | null;
          profile_name: string | null;
        }>(
          `INSERT INTO users
             (id, email, password_hash, role, is_active, email_verified, is_agent,
              name, profile, preferences, login_count, created_at, updated_at)
           VALUES
             ($1, $2, 'AGENT_NO_LOGIN', 'USER'::user_role, true, true, true,
              $3, $4::jsonb, '{}'::jsonb, 0, now(), now())
           ON CONFLICT (email) DO UPDATE
             SET is_agent   = true,
                 name       = COALESCE(
                                CASE WHEN users.name ~ '[^[:space:]]' THEN users.name END,
                                (SELECT p.name FROM user_profiles p
                                  WHERE p.user_id = users.id AND p.name ~ '[^[:space:]]'),
                                EXCLUDED.name),
                 updated_at = now()
           RETURNING id,
             CASE WHEN name ~ '[^[:space:]]' THEN name END AS name,
             (SELECT p.name FROM user_profiles p
               WHERE p.user_id = users.id AND p.name ~ '[^[:space:]]') AS profile_name`,
          [
            generatedId,
            normalizedEmail,
            resolvedName,
            JSON.stringify({
              email: normalizedEmail,
              isAgent: true,
              name: resolvedName,
            }),
          ],
        );
        const [upsertedRow] = insertUser.rows;
        if (!upsertedRow) {
          throw new Error("ensurePlanetaryAgent: upsert returned no row");
        }
        const finalId = upsertedRow.id;
        /** The name this agent keeps, which is what its Monica must come from. */
        const agentName =
          [upsertedRow.profile_name, upsertedRow.name].find(Boolean) ?? resolvedName;

        // ── Classify at creation (§18) ──────────────────────────────────────
        //
        // THIS is the agent producer. #666 added classification-at-creation to
        // `sync-debit` and `internal/agent-sync`, but `[MEASURED 2026-07-29]`
        // 370 of 370 arrivals over seven days carry THIS path's fingerprint and
        // 0 carry sync-debit's — so every new agent still landed unclassified
        // and the nightly backfill went on papering over it.
        //
        // The fingerprint that settles it: `users.created_at`,
        // `user_profiles.created_at` and `updated_at` agree to the MICROSECOND,
        // which only happens inside one transaction (`now()` is transaction-
        // start). Two autocommit statements differ by ~86ms on this database.
        // sync-debit also unconditionally inserts a `token_balances` row and
        // these arrivals have none.
        //
        // Resolution is from `agentName` — the string `user_profiles.name` holds —
        // because `checkAgentMonicaDrift.ts` re-derives from that column.
        // Classifying any other string would report as drift on a row written
        // correctly.
        const resolved = agentMonicaWithMethod(agentName, (error) =>
          _logger.warn(
            `[ensurePlanetaryAgent] unclassifiable phase in "${agentName}" —` +
              ` left for the nightly backfill to surface. ${String(error)}`,
          ),
        );
        const method = resolved?.method ?? null;
        const combined = resolved?.monica.combined ?? null;

        // §18o: each construction writes its OWN column, or four CHECK
        // constraints reject the row —
        //   monica_method_matches_column      method='X' requires monica_X NOT NULL
        //   monica_one_construction           at most ONE construction column set
        //   monica_constant_single_body_only  constant IS NULL OR method='single-body'
        //   monica_both_sects_present         both sects, or neither
        // An unresolvable name leaves every column NULL, which all four allow.
        //
        // The DO UPDATE branch is gated on `monica_method IS NULL` so this is
        // FIRST-TIME classification only: re-classification belongs to the
        // backfill, and an unconditional write could set a second construction
        // column on a row that already has one, or clobber a hand-authored
        // full-chart value.
        //
        // NB: no backticks in the SQL comments below — one would terminate this
        // template literal and break the build.
        await client.query(
          `INSERT INTO user_profiles
             (user_id, name, monica_method, monica_constant, monica_single,
              monica_two_body, monica_diurnal, monica_nocturnal, physics_model_version)
           VALUES
             ($1, $2, $3,
              CASE WHEN $3 = 'single-body' THEN $4::numeric END,
              CASE WHEN $3 = 'single-body' THEN $4::numeric END,
              CASE WHEN $3 = 'two-body'    THEN $4::numeric END,
              CASE WHEN $3 IS NOT NULL     THEN $5::numeric END,
              CASE WHEN $3 IS NOT NULL     THEN $6::numeric END,
              'esms-v2.0')
           ON CONFLICT (user_id) DO UPDATE
             SET name = COALESCE(
                   CASE WHEN user_profiles.name ~ '[^[:space:]]' THEN user_profiles.name END,
                   EXCLUDED.name),
                 -- first-time classification only; see the note above
                 monica_constant = CASE
                   WHEN user_profiles.monica_method IS NULL AND $3 = 'single-body'
                   THEN $4::numeric ELSE user_profiles.monica_constant END,
                 monica_single = CASE
                   WHEN user_profiles.monica_method IS NULL AND $3 = 'single-body'
                   THEN $4::numeric ELSE user_profiles.monica_single END,
                 monica_two_body = CASE
                   WHEN user_profiles.monica_method IS NULL AND $3 = 'two-body'
                   THEN $4::numeric ELSE user_profiles.monica_two_body END,
                 monica_diurnal = CASE
                   WHEN user_profiles.monica_method IS NULL AND $3 IS NOT NULL
                   THEN $5::numeric ELSE user_profiles.monica_diurnal END,
                 monica_nocturnal = CASE
                   WHEN user_profiles.monica_method IS NULL AND $3 IS NOT NULL
                   THEN $6::numeric ELSE user_profiles.monica_nocturnal END,
                 monica_method = COALESCE(user_profiles.monica_method, $3),
                 physics_model_version = 'esms-v2.0',
                 updated_at = CURRENT_TIMESTAMP`,
          [
            finalId,
            agentName,
            method,
            combined,
            resolved?.monica.diurnal ?? null,
            resolved?.monica.nocturnal ?? null,
          ],
        );

        // ── The chart invariant (§18), enforced where the paths converge ────
        //
        // `checkAgentMonicaDrift` fails on any agent whose name does not parse
        // as a placement AND whose chart is unusable (budget 0). Chiron was
        // exactly that row, and THIS transaction is what produced it.
        //
        // The check reads the row BACK rather than testing `resolvedName` up
        // front, and that is the whole point:
        //
        //   - On create there is no chart, so an unparseable name is refused.
        //   - On refresh — the DO UPDATE branch, reached when an existing user
        //     is being flipped to is_agent — the row may ALREADY carry a chart
        //     written by another producer (sync-debit, agent-sync, or by hand).
        //     A pre-check on the arguments cannot see that chart and would
        //     refuse a perfectly healthy agent. Reading post-upsert state is
        //     the only formulation that is correct for both.
        //
        // Throwing here rolls the transaction back, so the rejected row is
        // never constructible — as opposed to merely detected the next time CI
        // runs the gate against production.
        const verify = await client.query(
          `SELECT name, natal_positions FROM user_profiles WHERE user_id = $1`,
          [finalId],
        );
        const verified = verify.rows[0] as
          | { name: string | null; natal_positions: unknown }
          | undefined;
        if (
          !verified ||
          !agentIsClassifiable(verified.name, verified.natal_positions)
        ) {
          throw new AgentChartRequiredError(normalizedEmail, agentName);
        }
        // Another writer named this agent while it was being classified. Roll
        // back so that a retry classifies the name that was kept.
        if (resolved && verified.name !== agentName) {
          throw new Error(`ensurePlanetaryAgent: ${normalizedEmail} was named concurrently`);
        }
      });

      const fresh = await this.getUserByEmail(normalizedEmail);
      if (!fresh) {
        throw new Error(
          "ensurePlanetaryAgent: upsert succeeded but lookup returned no user",
        );
      }
      _logger.info("ensurePlanetaryAgent: agent provisioned/refreshed", {
        email: normalizedEmail,
        userId: fresh.id,
      });
      return fresh;
    } catch (error) {
      // A policy refusal is not an infrastructure failure, and must not be
      // laundered into one. Wrapping it in the generic Error below would erase
      // the type every caller uses to answer 422 instead of 500 — the whole
      // reason the error is typed.
      if (error instanceof AgentChartRequiredError) {
        _logger.warn("ensurePlanetaryAgent: refused unclassifiable agent", {
          email: error.agentEmail,
          name: error.agentName,
        });
        throw error;
      }
      if (error instanceof RetiredAgentAddressError) {
        _logger.warn("ensurePlanetaryAgent: refused retired address", {
          email: error.agentEmail,
        });
        throw error;
      }
      _logger.error("ensurePlanetaryAgent: failed to upsert agent", error);
      throw new Error("Failed to provision agent", { cause: error });
    }
  }

  /**
   * Update user profile
   */
  async updateUserProfile(
    userId: string,
    profileData: Partial<UserProfile>,
    fallbackEmail?: string,
  ): Promise<UserWithProfile | null> {
    await this.ensureInitialized();
    const db = await getDbModule();

    // Get existing user
    const user = await this.getUserById(userId);
    if (!user) {
      // Fallback: try resolving by email (handles Google sub vs DB id mismatch)
      if (fallbackEmail) {
        const byEmail = await this.getUserByEmail(fallbackEmail);
        if (byEmail) {
          return this.updateUserProfile(byEmail.id, profileData, fallbackEmail);
        }
      }
      return null;
    }

    // Merge profile data
    const updatedProfile = {
      ...user.profile,
      ...profileData,
      userId, // Ensure userId doesn't change
    };
    if (updatedProfile.birthData) {
      updatedProfile.birthData = enrichBirthDataWithInstant(updatedProfile.birthData);
      if (updatedProfile.natalChart) {
        updatedProfile.natalChart = {
          ...updatedProfile.natalChart,
          birthData: updatedProfile.birthData,
        };
      }
    }
    updatedProfile.onboardingComplete =
      profileData.onboardingComplete ??
      updatedProfile.onboardingComplete ??
      !!(updatedProfile.birthData && updatedProfile.natalChart);
    user.profile = updatedProfile;

    // Try PostgreSQL first
    if (db) {
      try {
        // Only touch dietary_preferences when the caller actually provided one,
        // so general-preferences callers don't clobber the dietary column.
        const hasDietaryUpdate = Object.prototype.hasOwnProperty.call(
          profileData,
          "dietaryPreferences",
        );
        const onboardingComplete = updatedProfile.onboardingComplete === true;
        const natalPositionsJson = jsonbOrNull(
          natalPositionsFromStoredChart(updatedProfile.natalChart),
        );
        const bd = updatedProfile.birthData;
        const rawWallMs = bd ? Date.parse(bd.dateTime) : Number.NaN;
        const birthLocalWallTime =
          bd && !Number.isNaN(rawWallMs)
            ? new Date(rawWallMs).toISOString().slice(0, 19)
            : null;
        const birthTimezone = bd?.timezone ?? null;
        const rawInstantMs = bd?.utcInstant ? Date.parse(bd.utcInstant) : Number.NaN;
        const birthTrueUtcInstant =
          bd?.utcInstant &&
          !Number.isNaN(rawInstantMs) &&
          birthTimezone &&
          birthLocalWallTime
            ? new Date(rawInstantMs).toISOString()
            : null;
        const birthTimezoneBasis = bd?.timezoneBasis ?? null;
        const birthInstantMigratedAt =
          birthLocalWallTime !== null || birthTimezoneBasis !== null
            ? new Date().toISOString()
            : null;

        await db.withTransaction(async (client) => {
          await client.query(
            `UPDATE users SET profile = $2, preferences = $3, updated_at = CURRENT_TIMESTAMP
             WHERE id = $1::uuid`,
            [
              userId,
              JSON.stringify(updatedProfile),
              JSON.stringify(updatedProfile.preferences ?? {}),
            ],
          );

          await client.query(
            `INSERT INTO user_profiles (
               user_id, name, birth_data, natal_chart, natal_positions,
               birth_local_wall_time, birth_true_utc_instant,
               birth_timezone, birth_timezone_basis, birth_instant_migrated_at,
               dietary_preferences, group_members, dining_groups, onboarding_completed,
               physics_model_version
             )
             VALUES (
               $1, $2, $3, $4, $5,
               $6::timestamp, $7::timestamptz,
               $8, $9, $10::timestamptz,
               $11, $12, $13, $14, 'esms-v2.0'
             )
             ON CONFLICT (user_id) DO UPDATE SET
               name = EXCLUDED.name,
               birth_data = EXCLUDED.birth_data,
               natal_chart = EXCLUDED.natal_chart,
               natal_positions = COALESCE(EXCLUDED.natal_positions, user_profiles.natal_positions),
               birth_local_wall_time = COALESCE(EXCLUDED.birth_local_wall_time, user_profiles.birth_local_wall_time),
               birth_true_utc_instant = CASE
                 WHEN EXCLUDED.birth_local_wall_time IS NOT NULL THEN EXCLUDED.birth_true_utc_instant
                 ELSE user_profiles.birth_true_utc_instant
               END,
               birth_timezone = COALESCE(EXCLUDED.birth_timezone, user_profiles.birth_timezone),
               birth_timezone_basis = COALESCE(EXCLUDED.birth_timezone_basis, user_profiles.birth_timezone_basis),
               birth_instant_migrated_at = COALESCE(EXCLUDED.birth_instant_migrated_at, user_profiles.birth_instant_migrated_at),
               dietary_preferences = CASE
                 WHEN $15::boolean THEN EXCLUDED.dietary_preferences
                 ELSE user_profiles.dietary_preferences
               END,
               group_members = EXCLUDED.group_members,
               dining_groups = EXCLUDED.dining_groups,
               onboarding_completed = EXCLUDED.onboarding_completed,
               onboarding_completed_at = CASE WHEN EXCLUDED.onboarding_completed AND NOT COALESCE(user_profiles.onboarding_completed, false) THEN CURRENT_TIMESTAMP ELSE user_profiles.onboarding_completed_at END,
               physics_model_version = 'esms-v2.0',
               updated_at = CURRENT_TIMESTAMP`,
            [
              userId,
              updatedProfile.name ?? "",
              jsonbOrNull(updatedProfile.birthData),
              jsonbOrNull(updatedProfile.natalChart),
              natalPositionsJson,
              birthLocalWallTime,
              birthTrueUtcInstant,
              birthTimezone,
              birthTimezoneBasis,
              birthInstantMigratedAt,
              JSON.stringify(updatedProfile.dietaryPreferences ?? {}),
              JSON.stringify(updatedProfile.groupMembers ?? []),
              JSON.stringify(updatedProfile.diningGroups ?? []),
              onboardingComplete,
              hasDietaryUpdate,
            ],
          );
        });

        _logger.info("User profile updated in PostgreSQL:", { userId });
      } catch (error) {
        _logger.error("PostgreSQL profile update failed:", error);
        throw new Error("Failed to update profile in database", { cause: error });
      }
    }

    // Update in-memory cache
    this.users.set(userId, user);
    _logger.info("User profile updated:", { userId });
    return user;
  }

  /**
   * Update user authentication data
   */
  async updateUserAuth(
    userId: string,
    authData: { passwordHash?: string; lastLoginAt?: Date },
  ): Promise<UserWithProfile | null> {
    await this.ensureInitialized();
    const db = await getDbModule();

    const user = await this.getUserById(userId);
    if (!user) {
      return null;
    }

    if (authData.passwordHash) {
      user.passwordHash = authData.passwordHash;
    }
    if (authData.lastLoginAt) {
      user.lastLoginAt = authData.lastLoginAt;
    }

    // Try PostgreSQL first
    if (db) {
      try {
        const updates: string[] = [];
        const params: unknown[] = [userId];
        let paramIndex = 2;

        if (authData.passwordHash) {
          updates.push(`password_hash = $${paramIndex++}`);
          params.push(authData.passwordHash);
        }
        if (authData.lastLoginAt) {
          updates.push(`last_login_at = $${paramIndex++}`);
          params.push(authData.lastLoginAt);
          updates.push(`login_count = login_count + 1`);
        }

        if (updates.length > 0) {
          await db.executeQuery(
            `UPDATE users SET ${updates.join(", ")}, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
            params,
          );
        }
      } catch (error) {
        _logger.error("PostgreSQL auth update failed:", error);
      }
    }

    // Update in-memory cache
    this.users.set(userId, user);
    return user;
  }

  /**
   * Update user role
   */
  async updateUserRole(userId: string, role: UserRole): Promise<boolean> {
    await this.ensureInitialized();
    const db = await getDbModule();

    const user = await this.getUserById(userId);
    if (!user) {
      return false;
    }

    // Try PostgreSQL first
    if (db) {
      try {
        const primaryRole = (role as string).toUpperCase();
        await db.executeQuery(
          `UPDATE users SET role = $2::user_role, updated_at = CURRENT_TIMESTAMP WHERE id = $1::uuid`,
          [userId, primaryRole],
        );
        _logger.info("User role updated in PostgreSQL:", { userId, role });
      } catch (error) {
        _logger.error("PostgreSQL role update failed:", error);
        return false;
      }
    }

    // Update in-memory cache
    user.roles = [role, "user" as UserRole];
    this.users.set(userId, user);
    return true;
  }

  /**
   * Check if user has completed onboarding
   */
  async hasCompletedOnboarding(userId: string): Promise<boolean> {
    await this.ensureInitialized();
    const db = await getDbModule();

    // Try PostgreSQL first
    if (db) {
      try {
        const result = await db.executeQuery<{ onboarding_completed: boolean | null }>(
          `SELECT onboarding_completed FROM user_profiles WHERE user_id = $1`,
          [userId],
        );
        const [row] = result.rows;
        if (row) {
          return row.onboarding_completed === true;
        }
      } catch (error) {
        _logger.warn("PostgreSQL query failed:", error);
      }
    }

    // Fallback to in-memory
    const user = this.users.get(userId);
    if (!user) {
      return false;
    }

    return !!(user.profile.birthData && user.profile.natalChart);
  }

  /**
   * Deactivate user
   */
  async deactivateUser(userId: string): Promise<boolean> {
    await this.ensureInitialized();
    const db = await getDbModule();

    const user = await this.getUserById(userId);
    if (!user) {
      return false;
    }

    // Try PostgreSQL first. A failed write must surface — returning true
    // after only mutating the in-memory cache would report a suspension
    // that never persisted.
    if (db) {
      try {
        await db.executeQuery(
          `UPDATE users SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
          [userId],
        );
      } catch (error) {
        _logger.error("PostgreSQL deactivation failed:", error);
        throw new Error("Failed to persist deactivation", { cause: error });
      }
    }

    // Update in-memory
    user.isActive = false;
    this.users.set(userId, user);
    _logger.info("User deactivated:", { userId });
    return true;
  }

  /**
   * Reactivate user (mirror of deactivateUser)
   */
  async activateUser(userId: string): Promise<boolean> {
    await this.ensureInitialized();
    const db = await getDbModule();

    const user = await this.getUserById(userId);
    if (!user) {
      return false;
    }

    if (db) {
      try {
        await db.executeQuery(
          `UPDATE users SET is_active = true, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
          [userId],
        );
      } catch (error) {
        _logger.error("PostgreSQL reactivation failed:", error);
        throw new Error("Failed to persist reactivation", { cause: error });
      }
    }

    // Update in-memory
    user.isActive = true;
    this.users.set(userId, user);
    _logger.info("User reactivated:", { userId });
    return true;
  }

  /**
   * Get the total number of active users
   */
  async getUserCount(): Promise<number> {
    await this.ensureInitialized();
    const db = await getDbModule();

    if (db) {
      try {
        const result = await db.executeQuery<{ count: string | number }>(
          "SELECT COUNT(*) as count FROM users WHERE is_active = true",
        );
        return parseInt(String(result.rows[0]?.count ?? "0"), 10);
      } catch (error) {
        _logger.warn("PostgreSQL count failed:", error);
      }
    }

    return this.users.size;
  }

  /**
   * Get all users (admin only)
   */
  async getAllUsers(): Promise<UserWithProfile[]> {
    await this.ensureInitialized();
    const db = await getDbModule();

    // Try PostgreSQL first
    if (db) {
      try {
        const result = await db.executeQuery<UserWithProfileRow>(
          `SELECT u.*, up.name as profile_name, up.birth_data, up.natal_chart,
                  up.dietary_preferences, up.group_members, up.dining_groups, up.onboarding_completed
           FROM users u
           LEFT JOIN user_profiles up ON u.id = up.user_id
           WHERE u.is_active = true
           ORDER BY u.created_at DESC`,
        );

        return result.rows.map((row: UserWithProfileRow) => this.rowToUserWithProfile(row));
      } catch (error) {
        _logger.warn("PostgreSQL query failed, using in-memory:", error);
      }
    }

    // Fallback to in-memory
    return Array.from(this.users.values());
  }

  /**
   * Check if email exists
   */
  async emailExists(email: string): Promise<boolean> {
    await this.ensureInitialized();
    const db = await getDbModule();
    const normalizedEmail = canonicalizeAgentEmail(email);

    // Try PostgreSQL first
    if (db) {
      try {
        const result = await db.executeQuery(
          `SELECT 1 FROM users WHERE email = $1 LIMIT 1`,
          [normalizedEmail],
        );
        return result.rows.length > 0;
      } catch (error) {
        _logger.warn("PostgreSQL query failed:", error);
      }
    }

    // Fallback to in-memory
    return this.emailIndex.has(normalizedEmail);
  }

  /**
   * Get user by Privy DID
   */
  async getUserByPrivyDid(privyDid: string): Promise<UserWithProfile | null> {
    await this.ensureInitialized();
    const db = await getDbModule();

    if (db) {
      try {
        const result = await db.executeQuery<UserWithProfileRow>(
          `SELECT u.*, up.name as profile_name, up.birth_data, up.natal_chart,
                  up.dietary_preferences, up.group_members, up.dining_groups, up.onboarding_completed
           FROM users u
           LEFT JOIN user_profiles up ON u.id = up.user_id
           WHERE u.privy_did = $1`,
          [privyDid],
        );

        const [row] = result.rows;
        if (row) {
          return this.rowToUserWithProfile(row);
        }
        return null;
      } catch (error) {
        _logger.error("PostgreSQL query failed in getUserByPrivyDid:", error);
        throw new Error("Database lookup by Privy DID failed", { cause: error });
      }
    }

    // Fallback to in-memory
    return Array.from(this.users.values()).find((u) => u.privyDid === privyDid) ?? null;
  }

  /**
   * Link a user with a Privy DID (and, when resolved server-side, the embedded
   * EVM wallet address). The wallet is written with COALESCE so a null address
   * (resolution failed this time) never wipes a previously-stored one.
   */
  async linkUserPrivyDid(
    userId: string,
    privyDid: string,
    walletAddress?: string,
  ): Promise<void> {
    await this.ensureInitialized();
    const db = await getDbModule();

    // Check for existing linkage to a different user
    const existingUser = await this.getUserByPrivyDid(privyDid);
    if (existingUser && existingUser.id !== userId) {
      throw new Error("Conflict: Privy DID is already linked to a different account");
    }

    if (db) {
      try {
        await db.executeQuery(
          `UPDATE users
             SET privy_did = $2,
                 wallet_address = COALESCE($3, wallet_address),
                 updated_at = CURRENT_TIMESTAMP
           WHERE id = $1::uuid`,
          [userId, privyDid, walletAddress ?? null],
        );
        _logger.info("Privy DID linked in PostgreSQL:", { userId, privyDid, hasWallet: !!walletAddress });
      } catch (error) {
        _logger.error("PostgreSQL linking failed in linkUserPrivyDid:", error);
        throw new Error("Failed to link Privy DID in database", { cause: error });
      }
    }

    // Always update in-memory fallback
    const user = this.users.get(userId);
    if (user) {
      user.privyDid = privyDid;
      if (walletAddress) {
        user.walletAddress = walletAddress;
      }
    }
  }

  /**
   * Unlink a user's Privy identity — clears both the DID and the embedded
   * wallet address. Idempotent (a no-op when nothing is linked).
   */
  async unlinkUserPrivyDid(userId: string): Promise<void> {
    await this.ensureInitialized();
    const db = await getDbModule();

    if (db) {
      try {
        await db.executeQuery(
          `UPDATE users
             SET privy_did = NULL,
                 wallet_address = NULL,
                 updated_at = CURRENT_TIMESTAMP
           WHERE id = $1::uuid`,
          [userId],
        );
        _logger.info("Privy DID unlinked in PostgreSQL:", { userId });
      } catch (error) {
        _logger.error("PostgreSQL unlinking failed in unlinkUserPrivyDid:", error);
        throw new Error("Failed to unlink Privy DID in database", { cause: error });
      }
    }

    // Always update in-memory fallback
    const user = this.users.get(userId);
    if (user) {
      delete user.privyDid;
      delete user.walletAddress;
    }
  }

  /**
   * Convert database row to UserWithProfile object
   */
  private rowToUserWithProfile(row: UserWithProfileRow): UserWithProfile {
    // Guarded JSON parsing: these are JSONB columns (node-postgres usually returns
    // them pre-parsed), but a text-typed or double-encoded value would otherwise
    // throw here and turn one corrupt row into a silent auth/profile-load outage.
    const columnBirthData = parseJsonColumn<UserProfile["birthData"] | undefined>(
      row.birth_data,
      undefined,
    );
    const columnNatalChart = parseJsonColumn<UserProfile["natalChart"] | undefined>(
      row.natal_chart,
      undefined,
    );

    // Legacy heal: users onboarded via /api/agent-forge/ignite before the
    // dual-write fix have their birth data + natal chart only in the
    // users.profile JSONB, never in the canonical user_profiles columns. The
    // column is authoritative when populated; fall back to the JSONB otherwise
    // so their /lab ELEMENTAL BALANCE / THERMODYNAMICS panels derive stats
    // instead of showing "AWAITING BACKEND". New writes go through
    // updateUserProfile (dual-writes both), so the column wins going forward and
    // this fallback only ever fires for un-backfilled legacy rows.
    const jsonbProfile = parseJsonColumn<Record<string, unknown>>(row.profile, {});
    const hasColumnBirthData = Object.keys(columnBirthData ?? {}).length > 0;
    const hasColumnNatalChart = Object.keys(columnNatalChart ?? {}).length > 0;
    const birthData = hasColumnBirthData
      ? columnBirthData
      : (jsonbProfile.birthData as UserProfile["birthData"] | undefined);
    const natalChart = hasColumnNatalChart
      ? columnNatalChart
      : (jsonbProfile.natalChart as UserProfile["natalChart"] | undefined);
    const dietaryPreferences = parseJsonColumn<Record<string, unknown>>(
      row.dietary_preferences,
      {},
    );
    // users.preferences is the canonical store for general preferences.
    // For legacy rows where general prefs were written to dietary_preferences,
    // fall back to that column if users.preferences is empty.
    const rawUserPrefs = parseJsonColumn<Record<string, unknown>>(
      row.preferences,
      {},
    );
    const preferences =
      Object.keys(rawUserPrefs).length > 0
        ? rawUserPrefs
        : dietaryPreferences;
    const groupMembers = parseJsonColumn<NonNullable<UserProfile["groupMembers"]>>(
      row.group_members,
      [],
    );
    const diningGroups = parseJsonColumn<NonNullable<UserProfile["diningGroups"]>>(
      row.dining_groups,
      [],
    );

    // Map single 'role' ENUM column back to roles array
    const dbRole = (row.role ?? "USER").toUpperCase();
    const roles =
      dbRole === "ADMIN"
        ? (["admin", "user"] as UserRole[])
        : (["user"] as UserRole[]);

    const profileName = row.profile_name ?? row.name;
    const resolvedBirthData = nonEmptyObject(birthData);
    const resolvedNatalChart = nonEmptyObject(natalChart);

    return {
      id: row.id,
      email: row.email,
      passwordHash: row.password_hash,
      roles,
      isActive: row.is_active,
      isAgent: row.is_agent === true,
      ...(row.privy_did ? { privyDid: row.privy_did } : {}),
      ...(row.wallet_address ? { walletAddress: row.wallet_address } : {}),
      createdAt: new Date(row.created_at),
      ...(row.last_login_at ? { lastLoginAt: new Date(row.last_login_at) } : {}),
      profile: {
        userId: row.id,
        ...(profileName ? { name: profileName } : {}),
        email: row.email,
        preferences,
        dietaryPreferences,
        // Same legacy heal as birthData/natalChart below: ignite-onboarded rows
        // set onboardingComplete in the JSONB but not the column.
        onboardingComplete:
          row.onboarding_completed === true ||
          jsonbProfile.onboardingComplete === true,
        ...(resolvedBirthData ? { birthData: resolvedBirthData } : {}),
        ...(resolvedNatalChart ? { natalChart: resolvedNatalChart } : {}),
        groupMembers,
        diningGroups,
      },
    };
  }
}

// Export singleton instance
export const userDatabase = new UserDatabaseService();
